"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/require-profile";

const schema = z.object({
  companyName: z.string().trim().min(2).max(150), contactName: z.string().trim().min(2).max(100), contactEmail: z.email(), phone: z.string().trim().min(5).max(30), companySize: z.string().min(1), location: z.string().trim().min(2).max(150), description: z.string().trim().min(50).max(3000), website: z.union([z.url(), z.literal("")]), industryId: z.coerce.number().int().positive(),
});

export async function saveEmployerProfile(formData: FormData) {
  const { supabase, user } = await requireProfile("employer");
  const parsed = schema.safeParse({ companyName: formData.get("companyName"), contactName: formData.get("contactName"), contactEmail: formData.get("contactEmail"), phone: formData.get("phone"), companySize: formData.get("companySize"), location: formData.get("location"), description: formData.get("description"), website: formData.get("website"), industryId: formData.get("industryId") });
  if (!parsed.success) redirect("/employer/profile?error=validation");
  const { error } = await supabase.from("employers").update({ company_name: parsed.data.companyName, contact_name: parsed.data.contactName, contact_email: parsed.data.contactEmail, phone: parsed.data.phone, company_size: parsed.data.companySize, location_text: parsed.data.location, description: parsed.data.description, website: parsed.data.website || null, industry_id: parsed.data.industryId }).eq("id", user.id);
  if (error) redirect("/employer/profile?error=save");
  await supabase.from("profiles").update({ onboarding_complete: true }).eq("id", user.id);
  redirect("/employer/profile?saved=1");
}
