// Pro as a Google Play subscription. Play's own sheet takes the payment; the purchase token
// then goes to the server, which asks Play what it is. Android only, and loaded only when
// used: a build without the native module still opens.
import { Platform } from "react-native";
import { billing, type Profile } from "./runtime";

export type Offer = { period: "monthly" | "yearly"; price: string; sku: string; token: string };

const iap = (): typeof import("expo-iap") => require("expo-iap");
// The base plans made in Play Console, named after how long they last.
const periods = ["monthly", "yearly"] as const;
let connected = false;
const connect = async () => {
  if (!connected) {
    await iap().initConnection();
    connected = true;
  }
};

/** What can be bought now, or null where nothing is for sale (not Android, no Play, not set up). */
export async function loadOffers(): Promise<{ offers: Offer[]; accountId: string } | null> {
  if (Platform.OS !== "android") return null;
  try {
    const { account_id, products } = await billing.account();
    await connect();
    const found = ((await iap().fetchProducts({ skus: products, type: "subs" })) ?? []) as any[];
    const offers: Offer[] = [];
    for (const product of found) {
      for (const period of periods) {
        const offer = (product.subscriptionOffers ?? []).find((o: any) => o.basePlanIdAndroid === period && o.offerTokenAndroid);
        if (offer && !offers.some((x) => x.period === period)) offers.push({ period, price: offer.displayPrice, sku: product.id, token: offer.offerTokenAndroid });
      }
    }
    return offers.length ? { offers, accountId: account_id } : null;
  } catch {
    return null;
  }
}

/** Opens Play's purchase sheet; resolves with the account once the server has the purchase. */
export function buy(offer: Offer, accountId: string): Promise<Profile> {
  const { requestPurchase, purchaseUpdatedListener, purchaseErrorListener } = iap();
  return new Promise((resolve, reject) => {
    const finish = (work: () => void) => {
      updated.remove();
      failed.remove();
      work();
    };
    const updated = purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== offer.sku || !purchase.purchaseToken) return;
      billing.verify(purchase.purchaseToken).then((user) => finish(() => resolve(user)), (error) => finish(() => reject(error)));
    });
    const failed = purchaseErrorListener((error) => finish(() => reject(error)));
    requestPurchase({
      type: "subs",
      request: { google: { skus: [offer.sku], subscriptionOffers: [{ sku: offer.sku, offerToken: offer.token }], obfuscatedAccountId: accountId } },
    }).catch((error) => finish(() => reject(error)));
  });
}

/** A subscription bought earlier (another phone, a reinstall) is given to this account again. */
export async function restore(): Promise<Profile | null> {
  if (Platform.OS !== "android") return null;
  try {
    await connect();
    let latest: Profile | null = null;
    for (const purchase of (await iap().getAvailablePurchases()) ?? []) {
      if (purchase.purchaseToken) latest = await billing.verify(purchase.purchaseToken).catch(() => latest);
    }
    return latest;
  } catch {
    return null;
  }
}
