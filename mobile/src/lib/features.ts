/**
 * Feature switches.
 * Bank connections are ON for the website and test builds, and OFF for App Store / Play Store builds
 * until Spendly is published by a registered company (Apple guideline 5.1.1(ix) requires banking
 * features to come from a legal entity, not an individual developer). Flip it in eas.json.
 */
export const BANKING_ENABLED = process.env.EXPO_PUBLIC_BANKING_ENABLED !== "false";

export const CONTACT_EMAIL = "premrathan2003@gmail.com";
