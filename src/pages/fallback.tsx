import type { GetStaticPropsContext } from "next";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

import PageHeader from "components/canvas-site/PageHeader";

export async function getStaticProps({ locale }: GetStaticPropsContext) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["canvas"])),
    },
  };
}

/** Served by the service worker when a page is requested offline. */
const Fallback = () => {
  const { t } = useTranslation("canvas");
  return (
    <PageHeader
      frame={t("offline.frame")}
      heading={t("offline.heading")}
      lede={t("offline.body")}
    />
  );
};

export default Fallback;
