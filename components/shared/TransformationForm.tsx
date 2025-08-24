"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import {
  aspectRatioOptions,
  creditFee,
  defaultValues,
  transformationTypes,
} from "@/constants";
import type { TransformationTypeKey as TTKey } from "@/constants";

import { CustomField } from "./CustomField";
import { useEffect, useState, useTransition } from "react";
import { AspectRatioKey, debounce, deepMergeObjects } from "@/lib/utils";
import MediaUploader from "./MediaUploader";
import TransformedImage from "./TransformedImage";
import { updateCredits } from "@/lib/actions/user.actions";
import { getCldImageUrl } from "next-cloudinary";
import { addImage, updateImage } from "@/lib/actions/image.actions";
import { useRouter } from "next/navigation";
import { InsufficientCreditsModal } from "./InsufficientCreditsModal";

/* -------------------- NEW TYPES FOR SOCIAL/BRAND -------------------- */

type SocialPreset = "square" | "portrait" | "linkedinBanner";

export interface TransformationFormProps {
  action: "Add" | "Update";
  data?: any;
  userId: string;
  type: TTKey;
  creditBalance: number;
  config?: any;

  /** NEW: show the Social preset select when true */
  isSocial?: boolean;

  /** NEW: if user has uploaded a watermark, enable Brand controls */
  userWatermarkPublicId?: string;
}

/* -------------------- ZOD SCHEMA (unchanged) -------------------- */

export const formSchema = z.object({
  title: z.string(),
  aspectRatio: z.string().optional(),
  color: z.string().optional(),
  prompt: z.string().optional(),
  publicId: z.string(),
});

/* -------------------- COMPONENT -------------------- */

const TransformationForm = ({
  action,
  data = null,
  userId,
  type,
  creditBalance,
  config = null,
  isSocial = false,
  userWatermarkPublicId = "",
}: TransformationFormProps) => {
  const transformationType = transformationTypes[type];
  const [image, setImage] = useState<any>(data);
  const [newTransformation, setNewTransformation] = useState<Transformations | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTransforming, setIsTransforming] = useState(false);
  const [transformationConfig, setTransformationConfig] = useState<any>(config);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // NEW: Social preset state + Brand busy spinner
  const [socialPreset, setSocialPreset] = useState<SocialPreset>("square");
  const [brandBusy, setBrandBusy] = useState(false);

  const initialValues =
    data && action === "Update"
      ? {
          title: data?.title,
          aspectRatio: data?.aspectRatio,
          color: data?.color,
          prompt: data?.prompt,
          publicId: data?.publicId,
        }
      : defaultValues;

  // 1. Define your form.
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: initialValues,
  });

  // -------------------- NEW HELPERS: SOCIAL + BRAND --------------------

  const onSocialPresetChange = (value: SocialPreset) => {
    setSocialPreset(value);

    const size =
      value === "square"
        ? { width: 1080, height: 1080 }
        : value === "portrait"
        ? { width: 1080, height: 1350 }
        : { width: 1584, height: 396 };

    // reflect new size in the preview image object
    setImage((prev: any) => ({
      ...prev,
      width: size.width,
      height: size.height,
    }));

    // add crop config for next-cloudinary
    // (your getCldImageUrl spreads transformationConfig)
    setNewTransformation((prev: any) =>
      deepMergeObjects(prev || {}, {
        crop: "fill",
        gravity: "auto",
        width: size.width,
        height: size.height,
      })
    );
  };

  async function uploadWatermark(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    setBrandBusy(true);
    const r = await fetch("/api/brand/watermark", { method: "POST", body: fd });
    setBrandBusy(false);
    if (!r.ok) throw new Error(await r.text());
  }

  async function applyWatermark() {
    const publicId = form.getValues().publicId || image?.publicId;
    if (!publicId) {
      alert("Upload/select an image first.");
      return;
    }
    setBrandBusy(true);
    const r = await fetch("/api/brand/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicId }),
    });
    setBrandBusy(false);
    if (!r.ok) {
      alert(await r.text());
      return;
    }
    const { url } = await r.json();
    window.open(url, "_blank");
  }

  // -------------------- SUBMIT HANDLER (unchanged) --------------------

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);

    if (data || image) {
      const transformationUrl = getCldImageUrl({
        width: image?.width,
        height: image?.height,
        src: image?.publicId,
        ...transformationConfig,
      });

      const imageData = {
        title: values.title,
        publicId: image?.publicId,
        transformationType: type,
        width: image?.width,
        height: image?.height,
        config: transformationConfig,
        secureURL: image?.secureURL,
        transformationURL: transformationUrl,
        aspectRatio: values.aspectRatio,
        prompt: values.prompt,
        color: values.color,
      };

      if (action === "Add") {
        try {
          const newImage = await addImage({
            image: imageData,
            userId,
            path: "/",
          });

          if (newImage) {
            form.reset();
            setImage(data);
            router.push(`/transformations/${newImage._id}`);
          }
        } catch (error) {
          console.log(error);
        }
      }

      if (action === "Update") {
        try {
          const updatedImage = await updateImage({
            image: {
              ...imageData,
              _id: data._id,
            },
            userId,
            path: `/transformations/${data._id}`,
          });

          if (updatedImage) {
            router.push(`/transformations/${updatedImage._id}`);
          }
        } catch (error) {
          console.log(error);
        }
      }
    }

    setIsSubmitting(false);
  }

  // -------------------- EXISTING HANDLERS (unchanged) --------------------

  const onSelectFieldHandler = (
    value: string,
    onChangeField: (value: string) => void
  ) => {
    const imageSize = aspectRatioOptions[value as AspectRatioKey];

    setImage((prevState: any) => ({
      ...prevState,
      aspectRatio: imageSize.aspectRatio,
      width: imageSize.width,
      height: imageSize.height,
    }));

    setNewTransformation(transformationType.config);

    return onChangeField(value);
  };

  const onInputChangeHandler = (
    fieldName: string,
    value: string,
    tType: string,
    onChangeField: (value: string) => void
  ) => {
    debounce(() => {
      setNewTransformation((prevState: any) => ({
        ...prevState,
        [tType]: {
          ...prevState?.[tType],
          [fieldName === "prompt" ? "prompt" : "to"]: value,
        },
      }));
    }, 1000)();

    return onChangeField(value);
  };

  const onTransformHandler = async () => {
    setIsTransforming(true);

    setTransformationConfig(
      deepMergeObjects(newTransformation, transformationConfig)
    );

    setNewTransformation(null);

    startTransition(async () => {
      await updateCredits(userId, creditFee);
    });
  };

  // initialize default config for types that don't need extra input
  useEffect(() => {
    if (image) {
      if (type === "restore" || type === "removeBackground") {
        setNewTransformation(transformationType.config);
      }
      if (type === "social" || isSocial) {
        // seed default square crop so "Apply Transformation" works immediately
        onSocialPresetChange(socialPreset);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, transformationType.config, type]);

  /* -------------------- RENDER -------------------- */

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {creditBalance < Math.abs(creditFee) && <InsufficientCreditsModal />}

        <CustomField
          control={form.control}
          name="title"
          formLabel="Image Title"
          className="w-full"
          render={({ field }) => <Input {...field} className="input-field" />}
        />


        {(type === "remove" || type === "recolor") && (
          <div className="prompt-field">
            <CustomField
              control={form.control}
              name="prompt"
              formLabel={
                type === "remove" ? "Object to remove" : "Object to recolor"
              }
              className="w-full"
              render={({ field }) => (
                <Input
                  value={field.value}
                  className="input-field"
                  onChange={(e) =>
                    onInputChangeHandler(
                      "prompt",
                      e.target.value,
                      type,
                      field.onChange
                    )
                  }
                />
              )}
            />

            {type === "recolor" && (
              <CustomField
                control={form.control}
                name="color"
                formLabel="Replacement Color"
                className="w-full"
                render={({ field }) => (
                  <Input
                    value={field.value}
                    className="input-field"
                    onChange={(e) =>
                      onInputChangeHandler(
                        "color",
                        e.target.value,
                        "recolor",
                        field.onChange
                      )
                    }
                  />
                )}
              />
            )}
          </div>
        )}

        {/* NEW: Social crop preset select */}
        {(isSocial || type === "social") && (
          <CustomField
            control={form.control}
            name="aspectRatio"
            formLabel="Social preset"
            className="w-full"
            render={() => (
              <Select
                value={socialPreset}
                onValueChange={(v) => onSocialPresetChange(v as SocialPreset)}
              >
                <SelectTrigger className="select-field">
                  <SelectValue placeholder="Choose preset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="square" className="select-item">
                    Instagram square (1080×1080)
                  </SelectItem>
                  <SelectItem value="portrait" className="select-item">
                    Instagram portrait (1080×1350)
                  </SelectItem>
                  <SelectItem value="linkedinBanner" className="select-item">
                    LinkedIn banner (1584×396)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        )}

        {/* NEW: Brand controls (upload watermark once, then apply) */}
        {type === "brand" && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <FormLabel className="min-w-32">Upload watermark</FormLabel>
              <FormControl>
                <input
                  type="file"
                  accept="image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      await uploadWatermark(file);
                      alert("Watermark uploaded.");
                    } catch (err: any) {
                      alert(err?.message || "Upload failed");
                    }
                  }}
                />
              </FormControl>
              {brandBusy && <span className="text-sm">Working…</span>}
            </div>

            <Button
              type="button"
              className="submit-button capitalize"
              disabled={brandBusy}
              onClick={applyWatermark}
            >
              Apply watermark
            </Button>
          </div>
        )}

        <div className="media-uploader-field">
          <CustomField
            control={form.control}
            name="publicId"
            className="flex size-full flex-col"
            render={({ field }) => (
              <MediaUploader
                onValueChange={field.onChange}
                setImage={setImage}
                publicId={field.value}
                image={image}
                type={type}
              />
            )}
          />

          <TransformedImage
            image={image}
            type={type}
            title={form.getValues().title}
            isTransforming={isTransforming}
            setIsTransforming={setIsTransforming}
            transformationConfig={transformationConfig}
          />
        </div>

        <div className="flex flex-col gap-4">
          <Button
            type="button"
            className="submit-button capitalize"
            disabled={isTransforming || newTransformation === null}
            onClick={onTransformHandler}
          >
            {isTransforming ? "Transforming..." : "Apply Transformation"}
          </Button>
          <Button
            type="submit"
            className="submit-button capitalize"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Save Image"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default TransformationForm;
