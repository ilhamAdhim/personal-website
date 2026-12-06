/* eslint-disable react/jsx-props-no-spreading */
import { ChakraProvider } from "@chakra-ui/react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import type { NextPage } from "next";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import { appWithTranslation } from "next-i18next";
import type { ReactNode } from "react";

import PortfolioLayout from "layout/PortfolioLayout";

import "lib/styles/globals.css";
import customTheme from "lib/styles/customTheme";

/*
 * The portfolio is styled with Tailwind. Chakra's reset and global styles are
 * injected without a cascade layer, so they would beat Tailwind's layered
 * utilities. Only the pages with their own layout (wedding/engagement) still
 * use Chakra's reset; the portfolio gets the theme without global styles.
 */
const portfolioTheme = {
  ...customTheme,
  styles: { ...customTheme.styles, global: {} },
};

type NextPageWithLayout = NextPage & {
  getLayout?: (page: ReactNode) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};

const MyApp = ({ Component, pageProps }: AppPropsWithLayout) => {
  const router = useRouter();
  const isPortfolio = !Component.getLayout;
  const getLayout =
    Component.getLayout ??
    ((page: ReactNode) => <PortfolioLayout>{page}</PortfolioLayout>);

  return (
    <ChakraProvider
      theme={isPortfolio ? portfolioTheme : customTheme}
      resetCSS={!isPortfolio}
    >
      <Head>
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width, shrink-to-fit=no, viewport-fit=cover"
        />
      </Head>
      {getLayout(
        <>
          <Component {...pageProps} />
          <Analytics />
          <SpeedInsights route={router.pathname} />
        </>
      )}
    </ChakraProvider>
  );
};

export default appWithTranslation(MyApp);
