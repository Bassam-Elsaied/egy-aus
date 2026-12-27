import { GetServerSideProps } from 'next';

export default function JobRedirect() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ params }) => {
  const id = typeof params?.id === 'string' ? params.id : '';
  return {
    redirect: {
      destination: id ? `/careers?job=${encodeURIComponent(id)}` : '/careers',
      permanent: false,
    },
  };
};
