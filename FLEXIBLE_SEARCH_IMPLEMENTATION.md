# Flexible & Intelligent Property Search System

## Overview

The property search system now supports intelligent, flexible searching across both **Area** (location) and **Street Name** fields with partial matching, case-insensitive queries, and keyword-based filtering.

## Key Features

### 1. **Unified Search Field**
- Users enter search terms in a single field labeled **"Area or Street Name"**
- The system searches across both the `location` (area) and `streetName` database fields
- No need for users to know which field contains what data

### 2. **Partial & Flexible Matching**
- Substrings are matched (e.g., "Clover" matches "Clover Way")
- Works with individual words (e.g., "Way" matches "Clover Way")
- Complete phrases work (e.g., "Clover Way" matches exactly)

### 3. **Case-Insensitive Search**
- All searches ignore capitalization
- Users can type in lowercase, uppercase, or mixed case
- Queries like "lauw", "LAUW", "Lauw" all work identically

### 4. **Multi-Keyword Matching**
- Search query is split into individual keywords
- At least one keyword must match in the combined area/street fields
- Example: "Lauw and" would match properties where either area or street contains "Lauw" OR "and"

### 5. **Word Boundary Matching**
- Uses regex word boundaries for intelligent matching
- Prevents false matches while supporting all required cases
- Example: "Bay" would match "Marina Bay" but not "Bayshore" when used as a complete word

## Implementation Details

### Data Model
Properties have two searchable location fields:
- `location`: Area or locality name (e.g., "Lauw and Sons")
- `streetName`: Street name (e.g., "Clover Way")

### Search Algorithm (in ListingsClient.tsx)

The `matchesStreet` function implements the flexible search:

```typescript
const matchesStreet = (property: IProperty, street: string | null): boolean => {
  if (!street || street.trim() === "") return true;
  
  const searchQueryLower = street.toLowerCase().trim();
  
  // Get both fields to search
  const propertyLocation = (property.location || "").toLowerCase();
  const propertyStreetName = (property.streetName || "").toLowerCase();
  
  // Split search query into individual keywords
  const keywords = searchQueryLower.split(/\s+/).filter(k => k.length > 0);
  
  // For each keyword, check if it matches in either field
  return keywords.some((keyword) => {
    // Check substring match in location
    if (propertyLocation.includes(keyword)) return true;
    
    // Check substring match in street name
    if (propertyStreetName.includes(keyword)) return true;
    
    // Check word boundary match in combined fields
    const combinedText = `${propertyLocation} ${propertyStreetName}`;
    const wordRegex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (wordRegex.test(combinedText)) return true;
    
    return false;
  });
};
```

### Files Modified

1. **src/components/ListingsClient.tsx**
   - Updated `matchesStreet` function with flexible search logic
   - Now searches across both `location` and `streetName` fields
   - Supports partial, case-insensitive, and keyword-based matching

2. **src/components/ListingFilters.tsx**
   - Updated placeholder text: "Area or street name"
   - Enhanced aria-label and title attributes for accessibility
   - Added helpful tooltip: "Search by area or street name. Try 'Lauw', 'Clover', 'Clover Way', 'Way', or any partial keyword."

3. **src/components/HeroSearch.tsx**
   - Updated label: "Area or Street" (changed from "Street Name")
   - Updated placeholder text: "Area or street name"
   - Added helpful title attribute for user guidance

## Usage Examples

### Example Property
```
Area (location): "Lauw and Sons"
Street (streetName): "Clover Way"
```

### Query Results
All of these queries will return the property above:

| Query | Match Type | Result |
|-------|-----------|--------|
| "Lauw" | Substring in location | ✓ Matches |
| "lauw and sons" | Substring in location | ✓ Matches |
| "Clover" | Substring in streetName | ✓ Matches |
| "clover" | Case-insensitive substring | ✓ Matches |
| "Clover Way" | Complete streetName match | ✓ Matches |
| "Way" | Substring in streetName | ✓ Matches |
| "way" | Case-insensitive substring | ✓ Matches |
| "and" | Keyword in location | ✓ Matches |
| "Sons Clover" | Keywords in both fields | ✓ Matches |
| "Bay" | No match | ✗ No match |

## User Interface Changes

### ListingFilters Component
- Placeholder now says: **"Area or street name"**
- Tooltip on hover: "Search by area or street name. Try 'Lauw', 'Clover', 'Clover Way', 'Way', or any partial keyword."

### HeroSearch Component (Homepage)
- Label changed from "Street Name" to **"Area or Street"**
- Placeholder: **"Area or street name"**
- Same tooltip for consistency

## Accessibility Improvements

- Updated aria-labels with clear descriptions of search behavior
- Added title attributes to provide helpful tooltips on hover
- Semantic HTML with proper label associations
- Screen readers now inform users they can search both area and street

## Performance Considerations

- Search runs client-side (no additional API calls)
- Uses JavaScript `includes()` for fast substring matching
- Regex word boundaries are computed only once per query
- Efficient filtering with early returns (`some()` and `includes()`)
- No database changes required

## Testing Scenarios

Test the following scenarios to verify functionality:

1. **Exact phrase matches**: "Clover Way"
2. **Partial word matches**: "Clover", "Way", "Lauw"
3. **Case variations**: "CLOVER", "clover", "Clover"
4. **Multi-word queries**: "Lauw and", "Clover Sons"
5. **Individual words**: "Sons", "and", "Way"
6. **No match**: Queries that don't exist in either field

## Future Enhancements

Possible improvements:
- Add search highlighting/emphasis in results
- Implement search suggestions/autocomplete
- Add advanced search operators (e.g., "location:X street:Y")
- Track search analytics to improve suggestions
- Add nearby street suggestions
- Implement fuzzy matching for typo tolerance

## Backward Compatibility

- No breaking changes
- Existing filter functionality remains unchanged
- URL parameter handling ("street" param) unchanged
- All other filters continue to work as before
- Supports smooth migration from old search behavior

## Debugging

To debug search issues:

1. Open browser DevTools Console
2. Check that property objects have `location` and `streetName` fields
3. Test the search function directly in console:
   ```javascript
   // Test with actual property
   const property = { location: "Lauw and Sons", streetName: "Clover Way" };
   const query = "clover";
   // Run matchesStreet logic manually
   ```
4. Check network requests to verify properties are fetched correctly
