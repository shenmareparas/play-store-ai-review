import { ThemeProvider } from "@/components/theme-provider";
export const metadata = {
  title: "Review Desk | Review inbox",
  robots: { index: false, follow: false },
};
export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );
}
