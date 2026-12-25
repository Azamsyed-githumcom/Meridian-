import { supabase, requireSupabase } from "@/lib/supabase.js";
import { ApiError, toApiError, validationError } from "@/services/errors.js";
import { clearServiceCaches } from "@/services/context.js";
import { b, mapSupplierProfile, mapUser, s, type Row } from "@/services/mappers.js";
import type { User } from "@/utils/types.js";

export type SessionProfile = Row;

export async function currentSession() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function currentProfile(): Promise<Row | null> {
  const user = await currentSession();
  if (!user) return null;
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw toApiError(error);
  return (data as Row | null) ?? null;
}

export async function requireProfile(): Promise<Row> {
  const profile = await currentProfile();
  if (!profile) throw new ApiError("Authentication required.", 401);
  if (!b(profile.active, true)) throw new ApiError("This account is inactive.", 403);
  return profile;
}

export async function requireRole(role: "ADMIN" | "SUPPLIER" | "BUYER"): Promise<Row> {
  const profile = await requireProfile();
  const actual = s(profile.role).toUpperCase();
  if (role === "ADMIN" && actual !== "ADMIN") throw new ApiError("Administrator access required.", 403);
  if (role === "SUPPLIER" && actual !== "SUPPLIER") throw new ApiError("Supplier access required.", 403);
  if (role === "BUYER" && actual !== "BUYER") throw new ApiError("Buyer access required.", 403);
  return profile;
}

export async function getAuthenticatedUser(): Promise<User | null> {
  const profile = await currentProfile();
  if (!profile) return null;
  const client = requireSupabase();
  const { data: supplier } = await client.from("suppliers").select("*").eq("user_id", profile.id).maybeSingle();
  return mapUser(profile, (supplier as Row | null) ?? null);
}

export function toCurrentUser(profile: Row, supplier: Row | null) {
  const user = mapUser(profile, supplier);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company: user.company,
    country: user.country,
    active: user.active,
    createdAt: user.createdAt,
    city: user.city,
    phone: user.phone,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    supplierProfile: supplier ? {
      id: s(supplier.id),
      companyName: s(supplier.company_name),
      slug: s(supplier.slug),
      verified: b(supplier.verified),
    } : null,
  };
}

function redirectFor(role: string) {
  return role === "ADMIN" ? "/admin" : role === "SUPPLIER" ? "/dashboard" : "/account";
}

export async function login(input: Record<string, unknown>) {
  const client = requireSupabase();
  const email = s(input.email).toLowerCase();
  const password = String(input.password ?? "");
  const role = s(input.role).toUpperCase();
  const errors: Record<string, string[]> = {};
  if (!email) errors.email = ["Email is required."];
  if (!password) errors.password = ["Password is required."];
  if (Object.keys(errors).length) throw validationError(errors, "Email and password are required.");

  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw toApiError(error);
  if (!data.user) throw new ApiError("Invalid email or password.", 401);

  const profile = await currentProfile();
  if (!profile) {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("Your account profile could not be found.", 404);
  }
  if (!b(profile.active, true)) {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("This account is inactive.", 403);
  }
  const actualRole = s(profile.role).toUpperCase();
  if (actualRole === "ADMIN") {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("Administrator accounts must sign in at /admin-login.", 403);
  }
  if (role === "SUPPLIER" && actualRole !== "SUPPLIER") {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("This account is not a supplier account.", 403);
  }
  if (role === "BUYER" && actualRole === "SUPPLIER") {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("This account is a supplier account. Sign in as supplier.", 403);
  }
  const supplier = actualRole === "SUPPLIER" ? await fetchSupplier(profile.id) : null;
  clearServiceCaches();
  return { status: "ok", redirect: redirectFor(actualRole), user: toCurrentUser(profile, supplier) };
}

export async function adminLogin(input: Record<string, unknown>) {
  const client = requireSupabase();
  const email = s(input.email).toLowerCase();
  const password = String(input.password ?? "");
  const errors: Record<string, string[]> = {};
  if (!email) errors.email = ["Administrator email is required."];
  if (!password) errors.password = ["Password is required."];
  if (Object.keys(errors).length) throw validationError(errors, "Email and password are required.");

  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw toApiError(error);
  if (!data.user) throw new ApiError("Invalid email or password.", 401);

  const profile = await currentProfile();
  if (!profile) {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("Your account profile could not be found.", 404);
  }
  if (!b(profile.active, true)) {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("This account is inactive.", 403);
  }
  if (s(profile.role).toUpperCase() !== "ADMIN") {
    await client.auth.signOut({ scope: "local" });
    throw new ApiError("Administrator access required.", 403);
  }

  clearServiceCaches();
  return { status: "ok", redirect: "/admin", user: toCurrentUser(profile, null) };
}

async function fetchSupplier(userId: string): Promise<Row | null> {
  const client = requireSupabase();
  const { data } = await client.from("suppliers").select("*").eq("user_id", userId).maybeSingle();
  return (data as Row | null) ?? null;
}

export async function register(input: Record<string, unknown>) {
  const client = requireSupabase();
  const role = s(input.role).toUpperCase() === "SUPPLIER" ? "SUPPLIER" : "BUYER";
  const name = s(input.name);
  const email = s(input.email).toLowerCase();
  const password = String(input.password ?? "");
  const company = s(input.company) || null;
  const country = s(input.country) || "Canada";
  const phone = s(input.phone) || null;
  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["Full name is required."];
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["A valid email is required."];
  if (password.length < 8) errors.password = ["Password must be at least 8 characters."];
  if (role === "SUPPLIER" && !company) errors.company = ["Company name is required for suppliers."];
  if (Object.keys(errors).length) throw validationError(errors);

  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: { name, role, company: company ?? "", country, phone: phone ?? "" },
    },
  });
  if (error) throw toApiError(error);

  if (!data.session || !data.user) {
    return { status: "ok", redirect: redirectFor(role), user: null, message: "Please check your email to confirm your account." };
  }

  const profile = await currentProfile();
  const supplier = profile && role === "SUPPLIER" ? await fetchSupplier(profile.id) : null;
  clearServiceCaches();
  return {
    status: "ok",
    redirect: redirectFor(role),
    user: profile ? toCurrentUser(profile, supplier as Row | null) : null,
  };
}

export async function logout() {
  const client = requireSupabase();
  await client.auth.signOut({ scope: "local" });
  clearServiceCaches();
  return { status: "ok" };
}

export async function changePassword(input: Record<string, unknown>) {
  const client = requireSupabase();
  const profile = await requireProfile();
  const currentPassword = String(input.currentPassword ?? "");
  const newPassword = String(input.newPassword ?? "");
  const errors: Record<string, string[]> = {};
  if (newPassword.length < 8) errors.newPassword = ["New password must be at least 8 characters."];
  if (!currentPassword) errors.currentPassword = ["Current password is required."];
  if (Object.keys(errors).length) throw validationError(errors);

  const { error: signInError } = await client.auth.signInWithPassword({ email: s(profile.email), password: currentPassword });
  if (signInError) throw validationError({ currentPassword: ["Current password is incorrect."] });
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw toApiError(error);
  return { status: "ok", message: "Password updated." };
}

export async function updateProfile(input: Record<string, unknown>) {
  const client = requireSupabase();
  const profile = await requireProfile();
  const role = s(profile.role).toUpperCase();
  const patch = {
    name: s(input.name, s(profile.name)) || s(profile.name),
    company: s(input.company) || null,
    phone: s(input.phone) || null,
    country: s(input.country) || null,
    city: s(input.city) || null,
    bio: s(input.bio) || null,
    avatar_url: s(input.avatarUrl) || null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await client.from("profiles").update(patch).eq("id", profile.id).select("*").single();
  if (error) throw toApiError(error);

  if (role === "SUPPLIER") {
    const supplierUpdate: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (input.companyName !== undefined || input.company !== undefined) {
      supplierUpdate.company_name = s(input.companyName, s(input.company) || s(patch.company) || s(profile.company));
    }
    if (input.tagline !== undefined) supplierUpdate.tagline = s(input.tagline);
    if (input.description !== undefined) supplierUpdate.description = s(input.description);
    if (input.specialties !== undefined) supplierUpdate.specialties = s(input.specialties);
    if (input.location !== undefined) supplierUpdate.location = s(input.location);
    if (input.country !== undefined) supplierUpdate.country = s(input.country) || s(profile.country) || "";
    if (input.website !== undefined) supplierUpdate.website = s(input.website);
    if (input.phone !== undefined) supplierUpdate.phone = s(input.phone) || "";
    if (input.contactName !== undefined || input.name !== undefined) {
      supplierUpdate.contact_name = s(input.contactName, s(patch.name));
    }
    if (input.address !== undefined) supplierUpdate.address = s(input.address);
    if (input.businessType !== undefined) supplierUpdate.business_type = s(input.businessType);
    if (input.employees !== undefined) supplierUpdate.employees = s(input.employees);
    const { error: supplierError } = await client.from("suppliers").update(supplierUpdate).eq("user_id", profile.id);
    if (supplierError) throw toApiError(supplierError);
  }
  const supplier = role === "SUPPLIER" ? await fetchSupplier(profile.id) : null;
  clearServiceCaches();
  return { status: "ok", message: "Profile updated.", user: toCurrentUser((data as Row) ?? profile, supplier) };
}

export async function updateSupplierProfile(input: Record<string, unknown>) {
  const client = requireSupabase();
  const profile = await requireRole("SUPPLIER");
  const errors: Record<string, string[]> = {};
  const companyName = s(input.companyName);
  const tagline = s(input.tagline);
  const description = s(input.description);
  const location = s(input.location);
  const country = s(input.country) || "Canada";
  if (!companyName) errors.companyName = ["Company name is required."];
  if (!tagline) errors.tagline = ["Tagline is required."];
  if (!description) errors.description = ["Description is required."];
  if (!location) errors.location = ["Location is required."];
  let founded: number | null = null;
  if (s(input.foundedYear)) {
    const year = Number(input.foundedYear);
    if (!Number.isFinite(year) || year < 1800 || year > 2100) errors.foundedYear = ["Enter a year between 1800 and 2100."];
    else founded = Math.round(year);
  }
  if (Object.keys(errors).length) throw validationError(errors);

  const certifications = s(input.certifications)
    .split(/[\r\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  const patch = {
    company_name: companyName,
    tagline,
    description,
    specialties: s(input.specialties),
    location,
    country,
    city: s(input.location),
    business_type: s(input.businessType),
    employees: s(input.employees),
    founded,
    certifications,
    contact_name: s(input.contactName) || s(profile.name),
    phone: s(input.phone),
    address: s(input.address),
    website: s(input.website),
    logo_url: s(input.logoUrl) || null,
    hero_image_url: s(input.heroImageUrl) || null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await client.from("suppliers").update(patch).eq("user_id", profile.id).select("*").single();
  if (error) throw toApiError(error);
  await client.from("profiles").update({
    company: companyName,
    country,
    city: s(input.location),
    phone: s(input.phone) || null,
    updated_at: new Date().toISOString(),
  }).eq("id", profile.id);
  clearServiceCaches();
  return {
    status: "ok",
    message: "Store profile saved.",
    profile: mapSupplierProfile(data as Row, profile),
  };
}
