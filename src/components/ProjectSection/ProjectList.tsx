import { SimpleGrid, chakra } from "@chakra-ui/react";

import RepositoryCard from "components/ProjectSection/RepositoryCard";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import useSmallViewport from "hooks/useViewport";
import type {
  IDataProjectsProps,
  IProjectCollectionProps,
} from "types/ProjectProps";

interface IProjectListProps extends IProjectCollectionProps {
  /**
   * Reveal the cards with the self-building wireframe effect instead of AOS.
   * Needs a BuildStageSection around the list.
   */
  selfBuild?: boolean;
}

const ProjectList: React.FC<IProjectListProps> = ({
  dataProjects,
  selfBuild = false,
}: IProjectListProps) => {
  const { isSmallViewport } = useSmallViewport();

  if (selfBuild) {
    return (
      <SimpleGrid mt={8} spacing={6} columns={[1, 1, 2, 2, 3]}>
        {dataProjects?.map((repo: IDataProjectsProps, index: number) => (
          <BuildPrimitive
            key={repo.id}
            mode="wireframe"
            delay={250 + index * 60}
          >
            <chakra.div>
              <RepositoryCard {...repo} />
            </chakra.div>
          </BuildPrimitive>
        ))}
      </SimpleGrid>
    );
  }

  return (
    <SimpleGrid
      mt={8}
      spacing={6}
      columns={[1, 1, 2, 2, 3]}
      data-aos="fade-down"
      data-aos-delay={500}
    >
      {dataProjects?.map((repo: IDataProjectsProps, index: number) => (
        <chakra.div
          key={repo.id}
          data-aos="fade-down"
          data-aos-delay={isSmallViewport ? 0 : index * 50}
        >
          <RepositoryCard {...repo} />
        </chakra.div>
      ))}
    </SimpleGrid>
  );
};

export default ProjectList;
