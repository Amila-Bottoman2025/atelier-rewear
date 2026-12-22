import { z } from "zod";
import { SA_PROVINCES } from "./config";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));

export const newsletterSchema = z.object({
  email,
  source: z.enum(["home", "footer"]).optional(),
  consent: z.literal(true, { message: "Please confirm you agree to receive newsletter emails" }),
  /** Honeypot: real users never fill this hidden field. */
  company: z.string().max(0).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email,
  subject: z.enum(["order", "sizing", "returns", "other"]),
  message: z.string().trim().min(10, "Add a little more detail").max(3000),
  consent: z.literal(true, { message: "Please confirm you consent to us storing your message to reply" }),
  company: z.string().max(0).optional(),
});

export const loginSchema = z.object({
  password: z.string().min(1).max(200),
});

const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^(\+27|0)[6-8]\d{8}$/, "Enter a South African mobile number, e.g. 082 123 4567"));

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email,
  phone,
  addressLine1: z.string().trim().min(4, "Enter your street address").max(120),
  addressLine2: z.string().trim().max(120).optional().default(""),
  suburb: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().min(2, "Enter your city").max(80),
  province: z.enum(SA_PROVINCES as unknown as [string, ...string[]]),
  postalCode: z.string().trim().regex(/^\d{4}$/, "Enter a 4-digit postal code"),
  deliveryMethod: z.enum(["paxi", "pudo", "pargo"]),
  note: z.string().trim().max(500).optional().default(""),
  items: z
    .array(z.object({ productId: z.string().trim().min(1).max(40), quantity: z.number().int().min(1).max(1) }))
    .min(1, "Your cart is empty")
    .max(20),
  agree: z.literal(true, { message: "Please accept the terms to continue" }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const adminProductUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(60).nullable(),
  department: z.enum(["women", "men"]),
  category: z.string().trim().min(2).max(30),
  priceCents: z.number().int().min(1000).max(100_000_000),
  size: z.string().trim().max(12).nullable(),
  condition: z.string().trim().min(2).max(20),
  stock: z.number().int().min(0).max(1),
  status: z.enum(["active", "draft", "archived"]),
  details: z.array(z.string().trim().min(2).max(200)).max(10),
  confirmNote: z.string().trim().max(300).nullable(),
  confirm: z.array(z.enum(["size", "brand", "colour", "fit"])).max(4),
});

export const adminSettingsSchema = z.object({
  shippingConfirmed: z.boolean(),
  flatShippingCents: z.number().int().min(0).max(10_000_000).nullable(),
  freeShippingThresholdCents: z.number().int().min(0).max(10_000_000).nullable(),
  announcement: z.string().trim().max(140).nullable(),
});

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  return first?.message ?? "Please check the form and try again";
}
