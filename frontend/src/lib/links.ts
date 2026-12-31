/** A web address to open, however it was typed. Anything that isn't one is treated as a host name. */
export function websiteUrl(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}
