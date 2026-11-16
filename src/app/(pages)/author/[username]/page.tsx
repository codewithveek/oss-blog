import AuthorPage from "@/src/app/components/pages/AuthorPage";

export default async function MainAuthorPage(
  props: {
    params: Promise<{ username: string }>;
  }
) {
  const params = await props.params;
  const { username } = params;

  return (
    <>
      <AuthorPage username={username} />
    </>
  );
}
// TODO: Implement fetching author data and posts from server not client
// TODO: Implement SEO and metadata for author pages
