/** Listing agent consent: co-broke listings allow share links without listing agent details. */
export function normalizeCobrokeFields<T extends {
  openToCobroke?: boolean;
  cobrokeHideListingAgent?: boolean;
}>(data: T): T {
  if (data.openToCobroke === true) {
    data.cobrokeHideListingAgent = true;
  } else if (data.openToCobroke === false) {
    data.cobrokeHideListingAgent = false;
  }
  return data;
}
