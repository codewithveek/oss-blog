"use client";
import {
  Box,
  Container,
  Text,
  Heading,
  VStack,
  useColorModeValue,
  Flex,
  Card,
  Stack,
  Avatar,
  CardBody,
} from "@chakra-ui/react";
import React, { Suspense } from "react";
import { Newsletter } from "../../NewsLetter";
import { useAuthor, useAuthorPosts } from "@/src/hooks";
import Loader from "../../Loader";
import PageWrapper from "../../PageWrapper";
import { PostGrid as PostsCards } from "@/src/components/site/post-card";

const AuthorPage = ({ username }: { username: string }) => {
  const bgColor = useColorModeValue("gray.100", "inherit");
  const textColor = useColorModeValue("gray.700", "gray.300");
  const { author, loading: isAuthorLoading } = useAuthor(username);
  const { posts, loading: isAuthorPostsLoading } = useAuthorPosts({ username });

  return (
    <PageWrapper>
      <Box minH="100vh" bg={bgColor} py={12} mb={8}>
        <Container maxW="7xl">

          {isAuthorLoading ? (
            <Card mb={12} h={200}>
              <Stack align={"center"} h="full" justify="center">
                <Loader />
              </Stack>
            </Card>
          ) : (
            <Card mb={6}>
              <CardBody>
                <Flex
                  direction={{ base: "column", md: "row" }}
                  align={{ base: "center", md: "start" }}
                  gap={8}
                >
                  <Avatar
                    src={author?.avatar as string}
                    name={author?.name}
                    w="128px"
                    h="128px"
                    borderRadius="full"
                    objectFit="cover"
                    border={"4px solid rgba(255, 255, 255, 0.6)"}
                  />

                  <VStack
                    flex={1}
                    align={{ base: "center", md: "start" }}
                    spacing={2}
                  >
                    <Stack gap={0} align={{ base: "center", md: "start" }}>
                      <Heading size="xl">{author?.name}</Heading>
                      <Text
                        as={"span"}
                        color={"gray.500"}
                        textAlign={{ base: "center", md: "left" }}
                      >
                        @{author?.username}
                      </Text>
                    </Stack>
                    {author?.title && (
                      <Text color="brand.500" fontWeight="medium">
                        {author?.title}
                      </Text>
                    )}
                    <Text
                      color={textColor}
                      maxW="2xl"
                      textAlign={{ base: "center", md: "left" }}
                    >
                      {author?.bio}
                    </Text>

                  </VStack>
                </Flex>
              </CardBody>
            </Card>
          )}
          <Card mb={12}>
            <CardBody>
              <Box mx={"auto"} maxW={"2xl"}>
                <Newsletter
                  isDark={false}
                  title="Subscribe to My Newsletter"
                  maxW={"2xl"}
                />
              </Box>
            </CardBody>
          </Card>

          <Box mt={8}>
            {" "}
            {!isAuthorLoading && author && (
              <Heading size="lg" mb={8}>
                Articles by {author?.name}
              </Heading>
            )}
            <Suspense>
              <PostsCards
                showAuthor={false}
                posts={posts}
                loading={isAuthorPostsLoading}
              />
            </Suspense>
          </Box>
        </Container>
      </Box>
    </PageWrapper>
  );
};

export default AuthorPage;
