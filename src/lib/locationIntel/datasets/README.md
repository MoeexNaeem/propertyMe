# Singapore Location Datasets

## schools.json
Source: https://data.gov.sg/dataset/school-directory-and-information
Format: GeoJSON FeatureCollection
Fields used: name, address, lat, lng

Bundled primary-school coordinates used when the OneMap Themes API is unavailable or returns no results. Regenerate with `npm run build:schools-dataset` (sources MOE geodata via PriOneRegViz).

## hawkers.json
Source: https://data.gov.sg/dataset/hawker-centres
Format: GeoJSON FeatureCollection
Fields used: name, lat, lng

## ura-master-plan.json
Source: https://data.gov.sg/dataset/master-plan-2019-land-use-layer
Format: GeoJSON FeatureCollection (polygons)
Fields used: LU_DESC (Land Use Description), PLN_AREA_N (Planning Area)

Download instructions:
1. Go to data.gov.sg
2. Search for the dataset name above
3. Download as GeoJSON
4. Place in this directory
5. Rename to match filename above

Note: datasets are gitignored due to file size.
Add to .gitignore: src/lib/locationIntel/datasets/*.json
