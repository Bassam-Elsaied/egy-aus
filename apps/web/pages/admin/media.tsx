// Keep old bookmarks working; the content editor checks the user's role.
export function getServerSideProps() {
  return { redirect: { destination: '/admin/content?tab=gallery', permanent: false } };
}

export default function MediaRedirect() {
  return null;
}
