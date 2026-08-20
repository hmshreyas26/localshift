import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

const browserExtensionAttributeSanitizer = `
  (() => {
    const injectedAttributes = ["bis_skin_checked"];

    const cleanElement = (element) => {
      for (const attribute of injectedAttributes) {
        element.removeAttribute(attribute);
      }
    };

    const cleanTree = (root) => {
      if (root.nodeType === Node.ELEMENT_NODE) {
        cleanElement(root);
      }

      if ("querySelectorAll" in root) {
        root.querySelectorAll("[bis_skin_checked]").forEach(cleanElement);
      }
    };

    cleanTree(document.documentElement);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "attributes") {
          cleanElement(mutation.target);
          continue;
        }

        mutation.addedNodes.forEach(cleanTree);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: injectedAttributes,
      childList: true,
      subtree: true,
    });

    window.addEventListener("load", () => {
      window.setTimeout(() => {
        cleanTree(document.documentElement);
        observer.disconnect();
      }, 3000);
    }, { once: true });
  })();
`;

export const metadata: Metadata = {
  title: { default: "LocalShift — Student part-time jobs", template: "%s | LocalShift" },
  description: "Find transparent, local part-time jobs that fit your student life.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "development" ? (
          <Script
            id="browser-extension-attribute-sanitizer"
            strategy="beforeInteractive"
            dangerouslySetInnerHTML={{ __html: browserExtensionAttributeSanitizer }}
          />
        ) : null}
      </head>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${manrope.variable} font-[var(--font-inter)] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
