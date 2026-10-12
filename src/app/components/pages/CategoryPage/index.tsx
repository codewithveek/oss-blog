"use client";
import { Box, Container, Heading, Text } from "@chakra-ui/react";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { PostSelect } from "@/src/types";
import { PostsCards } from "@/src/themes/smooth-land/PostsCards";
import PageWrapper from "../../PageWrapper";

export const CategoryPage = ({
  posts,
  categoryName,
}: {
  posts: any;
  categoryName: string;
}) => {

  return (
    <PageWrapper>
      <Container maxW="container.xl" py={8}>
        <Box mb={8}>
          <Heading as="h1" size="2xl" mb={2}>
            {categoryName}
          </Heading>
          <Text fontSize="lg">
            Posts in <Text as={"strong"}>&quot;{categoryName}&quot; </Text>{" "}
            category
          </Text>
        </Box>

        <PostsCards posts={posts} />
      </Container>
    </PageWrapper>
  );
};

export default CategoryPage;
