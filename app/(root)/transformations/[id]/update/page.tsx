import Header from "@/components/shared/Header";
import TransformationForm from "@/components/shared/TransformationForm";
import {
  transformationTypes,
  type TransformationTypeKey as TTKey, // 👈 import the type from constants
} from "@/constants";
import { getUserById } from "@/lib/actions/user.actions";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

const AddTransformationTypePage = async ({ params: { type } }: SearchParamProps) => {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const t = type as TTKey;       
  const transformation = transformationTypes[t];
  if (!transformation) redirect("/");

  const user = (await getUserById(userId)) as any;

  const isSocial = t === "social";
  const isBrand  = t === "brand";

  return (
    <>
      <Header title={transformation.title} subtitle={transformation.subTitle} />
      <section className="mt-10">
        <TransformationForm
          action="Add"
          userId={user._id}
          type={t}        
          creditBalance={user.creditBalance}
          isSocial={isSocial}
          userWatermarkPublicId={isBrand ? user.watermarkPublicId ?? "" : ""}
        />
      </section>
    </>
  );
};

export default AddTransformationTypePage;
