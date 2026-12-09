import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { buy, loadOffers, restore, type Offer } from "../billing";
import { t } from "../i18n";
import { type Profile } from "../runtime";
import { Button, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

/** Pro for sale inside the app (Google Play). Shown only when Play has something to sell. */
export default function ProOffer({ onProfile }: { onProfile: (profile: Profile) => void }) {
  const [sale, setSale] = useState<{ offers: Offer[]; accountId: string } | null>(null);
  const [busy, setBusy] = useState<Offer["period"] | "">("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    loadOffers().then((found) => alive && setSale(found));
    // A subscription bought earlier comes back by itself.
    restore().then((profile) => alive && profile && onProfile(profile));
    return () => {
      alive = false;
    };
  }, []);

  if (!sale) return null;
  const purchase = async (offer: Offer) => {
    setBusy(offer.period);
    setMessage("");
    try {
      const profile = await buy(offer, sale.accountId);
      onProfile(profile);
      setMessage(t(profile.plan === "pro" ? "playDone" : "playPending"));
    } catch (e: any) {
      // Closing Play's sheet is not a failure.
      if (e?.code !== "user-cancelled" && e?.code !== "E_USER_CANCELLED") setMessage(t(e?.error === "purchase_taken" ? "playTaken" : "playFailed"));
    } finally {
      setBusy("");
    }
  };
  return (
    <View style={styles.box}>
      <T style={styles.title}>{t("playPro")}</T>
      <T style={styles.lead}>{t("playLead")}</T>
      {sale.offers.map((offer) => (
        <Button
          key={offer.period}
          primary={offer.period === "yearly"}
          label={`${t(offer.period === "yearly" ? "playYearly" : "playMonthly")} · ${offer.price}`}
          icon={busy === offer.period ? <ActivityIndicator size="small" color={offer.period === "yearly" ? "#fff" : slate[600]} /> : undefined}
          disabled={!!busy}
          onPress={() => purchase(offer)}
        />
      ))}
      {message ? <T style={styles.lead} accessibilityRole="alert">{message}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  title: { fontFamily: font.semibold },
  lead: { color: slate[500] },
});
