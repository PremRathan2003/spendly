import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Href, router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { CONTACT_EMAIL } from "@/lib/features";

const UPDATED = "15 December 2026";

const sections: { h: string; p: string[] }[] = [
  { h: "Who we are", p: [
    `Spendly is a personal finance app built and run by Prem Rathan Addanki in Dublin, Ireland, who is the data controller for the personal data described here. Contact: ${CONTACT_EMAIL}.`,
  ]},
  { h: "What we collect", p: [
    "Account details: your name and email address, and a securely hashed password (handled by our login provider, Supabase).",
    "Finance data you add: accounts, transactions, categories and budgets you create in the app.",
    "Bank data (only if you choose to connect a bank): account names, balances and up to 90 days of transactions, received read-only through Enable Banking, a regulated Account Information Service Provider. We never see or store your bank password.",
    "Receipt photos (only if you use receipt scanning): used once to fill in a transaction, then discarded. Only the transaction you save is kept.",
    "Basic technical logs (such as request times and errors) that our hosting providers keep to run the service securely.",
  ]},
  { h: "Why we use it", p: [
    "To provide the app: show your balances, spending insights and budgets (legal basis: performing our contract with you, GDPR Art. 6(1)(b)).",
    "To connect your bank, only with your explicit consent, which you give on your bank's own page and can withdraw at any time (GDPR Art. 6(1)(a)).",
    "We do not sell your data, show ads, or use your data to train AI models.",
  ]},
  { h: "Where it's stored and who processes it", p: [
    "Supabase (database and login), hosted in the EU (Ireland).",
    "Render (our API server), hosted in the EU (Frankfurt, Germany).",
    "Vercel (hosting for the website's code; it doesn't store your finance data).",
    "Enable Banking Oy (Finland), for bank connections only.",
    "Anthropic (USA), only when you scan a receipt: the photo is sent to read the shop, amount and date, under standard contractual clauses. Spendly doesn't store the photo, and Anthropic doesn't use it to train its models.",
    "These providers act as our processors and only handle data to run Spendly.",
  ]},
  { h: "How long we keep it", p: [
    "Until you delete it. Bank access expires automatically after 90 days unless you renew it.",
    "To delete your account: open Spendly (app or website), go to Settings → \"Delete data or account\" → \"Delete my account permanently\". This permanently erases your login, accounts, transactions, budgets, plans, categories and shared-wallet memberships straight away, and withdraws any bank consent. Choose \"Delete my data, keep my login\" instead to keep your login and start again.",
    "Can't log in? Email us from the address you signed up with and we'll delete your account and data within 30 days.",
  ]},
  { h: "Security", p: [
    "All traffic uses HTTPS. Bank access tokens are encrypted in our database, and each user can only ever access their own data.",
  ]},
  { h: "Your rights", p: [
    "Under GDPR you can access, export, correct or delete your data, object to or restrict processing, and withdraw consent. Use Settings → \"Export my data\" or \"Delete data or account\", or email us.",
    "You can also complain to the Data Protection Commission (Ireland) at dataprotection.ie.",
  ]},
  { h: "Children", p: ["Spendly is not intended for anyone under 18."] },
  { h: "Changes", p: ["If this policy changes, we'll update the date above and tell you in the app if the change is significant."] },
];

export default function Privacy() {
  const { colors } = useTheme();
  const back = () => (router.canGoBack() ? router.back() : router.replace("/" as Href));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.page}>
        <Button title="Back" variant="ghost" onPress={back} icon={<ArrowLeft size={18} color={colors.text} />} />
        <View style={{ gap: spacing.xs }}>
          <AppText variant="display" style={{ fontSize: 30 }}>Privacy policy</AppText>
          <AppText variant="caption" color="muted">Last updated {UPDATED}</AppText>
        </View>
        {sections.map((s) => (
          <View key={s.h} style={{ gap: spacing.sm }}>
            <AppText variant="subtitle">{s.h}</AppText>
            {s.p.map((t, i) => (
              <AppText key={i} color="muted" style={{ lineHeight: 22 }}>{t}</AppText>
            ))}
          </View>
        ))}
        <Button title={`Email ${CONTACT_EMAIL}`} variant="secondary" onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { width: "100%", maxWidth: 720, alignSelf: "center", padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl * 2 },
});
