import "./globals.css";
import { IconSprite } from "../components/IconSprite";

export const metadata = {
  title: "UX Assignment Evaluation — Design submission",
  description:
    "A design submission experience. Submit a design file or Figma link and see how the submission flow works.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <IconSprite />
        {children}
      </body>
    </html>
  );
}
