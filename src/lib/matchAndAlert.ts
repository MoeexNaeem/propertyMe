import { connectDB } from "@/lib/db";
import { expandSavedSearchPropertyTypes } from "@/lib/filterOptions";
import SavedSearch, { ISavedSearchFilters } from "@/lib/models/SavedSearch";
import User from "@/lib/models/User";
import Notification from "@/lib/models/Notification";
import { sendPropertyAlertEmail } from "@/lib/email/sendPropertyAlertEmail";

interface PropertySnapshot {
  _id: string | { toString(): string };
  propertyTitle?: string;
  price: number;
  district?: string;
  bedrooms?: number;
  bathrooms?: number;
  propertyType?: string;
  nearMrt?: string;
  condition?: string;
  tenure?: string;
  facing?: string;
  landSize?: number;
  amenities?: string[];
  listingType?: string;
  walkingDistanceToNearestMrtM?: number;
  walkingMinutesToNearestMrt?: number;
  schoolsWithin1km?: Array<{ name: string; distanceM: number }>;
}

function matchesMustHaveFeature(property: PropertySnapshot, feature: string): boolean {
  switch (feature) {
    case "Within 1km to MRT":
      return (
        (property.walkingDistanceToNearestMrtM != null &&
          property.walkingDistanceToNearestMrtM > 0 &&
          property.walkingDistanceToNearestMrtM <= 1000) ||
        (property.walkingMinutesToNearestMrt != null &&
          property.walkingMinutesToNearestMrt > 0 &&
          !!property.nearMrt)
      );
    case "Near Schools":
      return (property.schoolsWithin1km?.length ?? 0) > 0;
    default:
      return (property.amenities ?? []).includes(feature);
  }
}

function matches(property: PropertySnapshot, filters: ISavedSearchFilters): boolean {
  const {
    listingType,
    propertyTypes,
    districts,
    priceMin,
    priceMax,
    minBedrooms,
    maxBedrooms,
    tenure,
    facing,
    condition,
    mrt,
    landSizeMin,
    landSizeMax,
    amenities,
  } = filters;

  // listingType on saved search vs property
  if (listingType && listingType.length > 0) {
    const propListing = property.listingType ?? "For Sale";
    if (!listingType.includes(propListing)) return false;
  }

  if (propertyTypes && propertyTypes.length > 0) {
    const expandedTypes = expandSavedSearchPropertyTypes(propertyTypes);
    if (!property.propertyType || !expandedTypes.includes(property.propertyType)) return false;
  }
  if (districts && districts.length > 0) {
    if (!property.district || !districts.includes(property.district)) return false;
  }
  if (priceMin !== undefined && priceMin > 0 && property.price < priceMin) return false;
  if (priceMax !== undefined && priceMax > 0 && property.price > priceMax) return false;

  if (minBedrooms !== undefined && minBedrooms > 0) {
    if (property.bedrooms === undefined || property.bedrooms < minBedrooms) return false;
  }
  if (maxBedrooms !== undefined && maxBedrooms > 0) {
    if (property.bedrooms === undefined || property.bedrooms > maxBedrooms) return false;
  }

  if (tenure && tenure.length > 0) {
    if (!property.tenure || !tenure.includes(property.tenure)) return false;
  }
  if (facing && facing.length > 0) {
    if (!property.facing || !facing.includes(property.facing)) return false;
  }
  if (condition && condition.length > 0) {
    if (!property.condition || !condition.includes(property.condition)) return false;
  }
  if (mrt && mrt.length > 0) {
    if (!property.nearMrt || !mrt.includes(property.nearMrt)) return false;
  }
  if (landSizeMin !== undefined && landSizeMin > 0) {
    if (property.landSize === undefined || property.landSize < landSizeMin) return false;
  }
  if (landSizeMax !== undefined && landSizeMax > 0) {
    if (property.landSize === undefined || property.landSize > landSizeMax) return false;
  }
  if (amenities && amenities.length > 0) {
    if (!amenities.every((a) => matchesMustHaveFeature(property, a))) return false;
  }

  return true;
}

/**
 * Find all users with alert-enabled saved searches matching the approved property,
 * then send each a property alert email.
 * Fire-and-forget safe — never throws.
 */
export async function matchAndAlert(property: PropertySnapshot): Promise<void> {
  await connectDB();

  const searches = await SavedSearch.find({ alertEnabled: true }).lean();
  if (searches.length === 0) return;

  const matched = searches.filter((s) => matches(property, s.filters ?? {}));
  if (matched.length === 0) return;

  const userIds = [...new Set(matched.map((s) => String(s.buyerId)))];
  const users = await User.find({ _id: { $in: userIds } })
    .select("_id name email role")
    .lean();

  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const propertyId = String(property._id);

  await Promise.allSettled(
    matched.map(async (search) => {
      const recipient = userMap.get(String(search.buyerId));
      if (!recipient) return;

      const recipientRole = recipient.role === "agent" ? "agent" : "buyer";

      try {
        await sendPropertyAlertEmail({
          recipientEmail: recipient.email,
          recipientName: recipient.name,
          recipientRole,
          savedSearchName: search.name,
          property: {
            id: propertyId,
            title: property.propertyTitle ?? "New Listing",
            price: property.price,
            district: property.district ?? "",
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            propertyType: property.propertyType ?? "",
            nearMrt: property.nearMrt,
          },
        });

        await Notification.create({
          userId: search.buyerId,
          type: "property_match",
          title: `New match for "${search.name}"`,
          message: `${property.propertyTitle ?? "A new listing"} in ${property.district ?? "Singapore"} matches your saved search.`,
          propertyId,
          propertyTitle: property.propertyTitle,
        });

        await SavedSearch.findByIdAndUpdate(search._id, { lastAlertedAt: new Date() });
      } catch (err) {
        console.error(`[matchAndAlert] Failed to alert ${recipient.email}:`, err);
      }
    })
  );
}
