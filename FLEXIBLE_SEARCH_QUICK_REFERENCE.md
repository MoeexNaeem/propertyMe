# Flexible Search - Quick Reference Guide

## How the Search Works

Users can now search properties using a single **"Area or Street Name"** field that intelligently searches across both:
- **Area/Location** (e.g., "Lauw and Sons")  
- **Street Name** (e.g., "Clover Way")

## Key Capabilities

✅ **Partial Matching** - Match any substring of area or street  
✅ **Case-Insensitive** - "clover", "CLOVER", "Clover" all work  
✅ **Multi-Field Search** - Single query searches both area and street  
✅ **Keyword Matching** - Individual words work independently  
✅ **Flexible Input** - Users don't need to know field structure  

## Search Examples

### Property Details
```
Area: "Lauw and Sons"
Street: "Clover Way"
```

### Sample Queries That Work

| Query | Searches In | Result |
|-------|-----------|--------|
| **Lauw** | Area | ✓ Found |
| **lauw and sons** | Area (case-insensitive) | ✓ Found |
| **Clover** | Street | ✓ Found |
| **clover way** | Street | ✓ Found |
| **Way** | Street | ✓ Found |
| **way** | Street (case-insensitive) | ✓ Found |
| **and** | Area (keyword) | ✓ Found |
| **Sons** | Area (keyword) | ✓ Found |
| **Clover Sons** | Both fields | ✓ Found |
| **Bay** | Neither field | ✗ Not Found |

## UI Updates

### ListingFilters (Sidebar on /listings)
```
Placeholder: "Area or street name"
Tooltip: "Search by area or street name. Try 'Lauw', 'Clover', 'Clover Way', 'Way', or any partial keyword."
```

### HeroSearch (Homepage)
```
Label: "Area or Street"
Placeholder: "Area or street name"
Tooltip: "Search by area or street name. Try 'Lauw', 'Clover', 'Clover Way', 'Way', or any partial keyword."
```

## Technical Details

### Algorithm
1. Convert query to lowercase
2. Split into individual keywords
3. For each keyword:
   - Check if substring exists in area (location) field
   - Check if substring exists in street (streetName) field
   - Check if it matches as a complete word
4. Return if ANY keyword matches in ANY field

### No Changes Needed
- ✓ No database modifications required
- ✓ No API changes needed
- ✓ Backward compatible
- ✓ Client-side filtering (fast)

## Real-World Scenarios

### Scenario 1: Buyer Searches for "Lauw"
**Query:** "Lauw"  
**Results:** All properties in "Lauw and Sons" area + any with "Lauw" in street name  
**Why:** Substring match in area field

### Scenario 2: Buyer Searches for Street
**Query:** "Clover Way"  
**Results:** All "Clover Way" properties regardless of area  
**Why:** Complete match in street name field

### Scenario 3: Buyer Searches for "Way"
**Query:** "Way"  
**Results:** All properties with "Way" in street name ("Clover Way", "Expressway", "Away St", etc.)  
**Why:** Substring match in street name field

### Scenario 4: Mixed Area/Street Search
**Query:** "Clover Sons"  
**Results:** Properties matching either:
- Streets containing "Clover" → "Clover Way"
- Area/Street containing "Sons" → "Lauw and Sons"  
**Why:** Multiple keywords - matches if any keyword appears in any field

## Developer Notes

**File Changes:**
- `src/components/ListingsClient.tsx` - Updated matchesStreet function
- `src/components/ListingFilters.tsx` - Updated UI labels
- `src/components/HeroSearch.tsx` - Updated UI labels

**No Breaking Changes:**
- Existing filters continue to work
- URL parameters unchanged ("street" param still used)
- All other search filters operational

## Testing Checklist

- [ ] Search "Lauw" → finds area match
- [ ] Search "lauw" → case-insensitive works
- [ ] Search "Clover" → finds street match
- [ ] Search "Way" → finds street keyword
- [ ] Search "Clover Way" → full phrase works
- [ ] Search "and" → area keyword match
- [ ] Search "Clover Sons" → multi-keyword works
- [ ] Empty search → shows all properties
- [ ] Non-existent term → shows no results

## Troubleshooting

**Q: Search returns no results even though property exists?**  
A: Check property has data in `location` and/or `streetName` fields in database

**Q: Search is too broad?**  
A: This is by design - flexible matching helps users find properties they might miss with exact matching

**Q: Can we add more fields to search?**  
A: Yes - update the matchesStreet function to include additional fields like `nearMrt` or `propertyTitle`
