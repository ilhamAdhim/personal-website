import { Box, Button, Flex, Text, chakra } from "@chakra-ui/react";
import type { InferGetStaticPropsType, NextPage } from "next";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import Link from "next/link";
import { useMemo } from "react";
import { FaArrowDown, FaArrowRight, FaLinkedin } from "react-icons/fa";

import HeadingAccent from "components/HeadingAccent";
import HeroSection from "components/HeroSection";
import MetaData from "components/Metadata";
import MotionBox from "components/motion/Box";
import ProjectList from "components/ProjectSection/ProjectList";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import CursorCanvasOverlay from "components/self-build/CursorCanvasOverlay";
import SwarmFinaleCanvas from "components/self-build/SwarmFinaleCanvas";
import TestimonialsSection from "components/TestimonialSection";
import type { TestimonialType } from "components/TestimonialSection";
import useSmallViewport from "hooks/useViewport";
import type { IDataProjectsProps } from "types/ProjectProps";

const CARDS_PER_SLIDE = 4;

function chunkArray<T>(arr: T[], size: number): T[][] {
  if (!Array.isArray(arr) || size <= 0) {
    return [];
  }
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

export async function getStaticProps({ locale }: any) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ["landingPage"])),
      language: locale,
    },
  };
}

const Home: NextPage<InferGetStaticPropsType<typeof getStaticProps>> = (
  props
) => {
  const { isSmallViewport } = useSmallViewport();

  const { t } = useTranslation("landingPage");

  // Computed during render (not in an effect) so the cards are in the
  // server-rendered HTML.
  const landingPage =
    props._nextI18Next?.initialI18nStore?.[props.language]?.landingPage;

  const featuredProjects: IDataProjectsProps[] = useMemo(
    () => landingPage?.FeaturedProjects?.projects ?? [],
    [landingPage]
  );

  const dataTestimonial = useMemo(() => {
    const testimonials: TestimonialType[] =
      landingPage?.testimonials?.list ?? [];
    return chunkArray(
      testimonials,
      isSmallViewport ? testimonials.length : CARDS_PER_SLIDE
    );
  }, [landingPage, isSmallViewport]);

  return (
    <>
      <MetaData
        title="Ilham Adhim | Home"
        description="Muhammad Ilham Adhim is a Front-End Developer from Indonesia. He Uses React, Typescript, and Next JS as main tech stack. Read more..."
      />
      <CursorCanvasOverlay />
      <Box mb={8} display={{ md: "flex" }} alignItems="center" minHeight="70vh">
        <BuildStageSection budgetMs={1500}>
          <HeroSection />
          <Flex justifyContent="center" marginTop={["3em", "8em"]}>
            <MotionBox
              animate={{
                y: 10,
              }}
              transition={{
                from: 0,
                duration: 1,
                ease: "easeInOut",
                repeat: Infinity,
                repeatType: "reverse",
              }}
            >
              <Link href="#nextpart" passHref>
                <chakra.div
                  fontSize="2em"
                  fontWeight="bold"
                  _hover={{
                    color: `teal.500`,
                  }}
                >
                  <FaArrowDown />
                </chakra.div>
              </Link>
            </MotionBox>
          </Flex>
        </BuildStageSection>
      </Box>

      <BuildStageSection
        id="nextpart"
        pt={["24", "0"]}
        mx={isSmallViewport ? 6 : 0}
        textAlign={isSmallViewport ? "center" : "justify"}
      >
        <BuildPrimitive mode="typewriter">
          <chakra.h2 display="inline-block">
            <HeadingAccent
              text={t("FeaturedProjects.title")}
              withUnderline={false}
            />
          </chakra.h2>
        </BuildPrimitive>
        <BuildPrimitive mode="fade-snap" delay={150}>
          <Text color="gray.500">{t("FeaturedProjects.subTitle")}.</Text>
        </BuildPrimitive>
        <ProjectList dataProjects={featuredProjects} selfBuild />
        <Flex justifyContent="center">
          <Link href="/projects" passHref>
            <BuildPrimitive mode="paint-fill" delay={600}>
              <Button mt="12">
                {t("CTA")}
                <chakra.span ml="2">
                  <FaArrowRight />
                </chakra.span>
              </Button>
            </BuildPrimitive>
          </Link>
        </Flex>
      </BuildStageSection>

      <BuildStageSection pt={[8, 24]} mx={isSmallViewport ? 6 : 0}>
        <BuildPrimitive mode="typewriter">
          <chakra.h2 display="inline-block">
            <HeadingAccent text="Testimonial" withUnderline />
          </chakra.h2>
        </BuildPrimitive>
        <BuildPrimitive mode="wireframe" delay={200}>
          <Box mt={8} mb={16}>
            <TestimonialsSection testimonial={dataTestimonial} />
          </Box>
        </BuildPrimitive>
      </BuildStageSection>

      <BuildStageSection
        as="section"
        aria-label={t("finale.word")}
        pt={[8, 16]}
        pb={[16, 24]}
        mx={isSmallViewport ? 6 : 0}
        textAlign="center"
      >
        <SwarmFinaleCanvas word={t("finale.word")} />
        <BuildPrimitive mode="fade-snap" delay={300}>
          <Text color="gray.500" fontSize={["md", "lg"]} mt={2}>
            {t("finale.subtitle")}
          </Text>
        </BuildPrimitive>
        <Flex justifyContent="center" mt={8}>
          <BuildPrimitive mode="paint-fill" delay={550}>
            <Button
              as="a"
              href="https://www.linkedin.com/in/muhammad-ilham-adhim/"
              target="_blank"
              rel="noopener noreferrer"
              size="lg"
              color="white"
              bgGradient="linear(to-l, #0ea5e9,#2563eb)"
              _hover={{ bgGradient: "linear(to-l, #2563eb, #0ea5e9)" }}
              leftIcon={<FaLinkedin />}
            >
              {t("finale.cta")}
            </Button>
          </BuildPrimitive>
        </Flex>
      </BuildStageSection>
    </>
  );
};

export default Home;
