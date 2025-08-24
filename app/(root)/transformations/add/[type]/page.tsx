// app/(root)/transformations/add/[type]/page.tsx
import Header from "@/components/shared/Header";
import TransformationForm from "@/components/shared/TransformationForm";
import { transformationTypes } from "@/constants";
import { getUserById } from "@/lib/actions/user.actions";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

const AddTransformationTypePage = async ({ params: { type } }: SearchParamProps) => {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const transformation = transformationTypes[type as keyof typeof transformationTypes];
  if (!transformation) redirect("/");

  const user = (await getUserById(userId)) as any;

  const isSocial = transformation.type === "social";
  const isBrand = transformation.type === "brand";

  return (
    <>
      <Header title={transformation.title} subtitle={transformation.subTitle} />
      <section className="mt-10">
        <TransformationForm
          action="Add"
          userId={user._id}
          type={transformation.type as TransformationTypeKey}
          creditBalance={user.creditBalance}
          isSocial={isSocial}
          userWatermarkPublicId={isBrand ? user.watermarkPublicId ?? "" : ""}
        />
      </section>
    </>
  );
};

export default AddTransformationTypePage;
