import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex justify-center items-center py-20">
      <SignIn
        appearance={{
          variables: {
            colorPrimary: '#6C63C7',
            colorBackground: '#FFFFFF',
            colorText: '#1E2433',
            borderRadius: '0.5rem',
          },
        }}
      />
    </div>
  );
}
