export type OrderAddress = {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

export type OrderLineItem = {
  name: string;
  productName?: string;
  productSlug?: string;
  variantId?: string;
  variantName?: string;
  size?: string;
  gender?: string;
  /** Marketplace / printer label e.g. M11, W9 — when set, prefer over computed short label. */
  sizeLabel?: string;
  baseColor?: string;
  secondaryColor?: string;
  quantity: number;
  amount: number;
  image?: string;
  studentName?: string;
  /** Paid waitlist reservation — ships when product arrives. */
  isPreOrder?: boolean;
};

export type OrderCustomer = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type OrderShipping = {
  name?: string | null;
  address?: OrderAddress | null;
};

export type AdminOrder = {
  id: string;
  status: string;
  currency: string;
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  orderNumber: string | null;
  customer: OrderCustomer | null;
  shipping: OrderShipping | null;
  lineItems: OrderLineItem[];
  paymentMethod?: string | null;
  discountCode?: string | null;
  /** One-time UGC creator sample code (CREATOR-XXXXXX). */
  creatorCode?: string | null;
  creatorName?: string | null;
  hasPreOrder?: boolean;
  /** Internal admin-only notes (not shown to customers). */
  adminNotes?: string | null;
  /** Order channel: voronyz.com or marketplace name (etsy, ebay, …). */
  source: string;
  /** Marketplace / external platform order id (null for site orders). */
  externalOrderId?: string | null;
  /** Deep link to the order on its marketplace (Etsy/TikTok/eBay/Amazon). */
  externalOrderUrl?: string | null;
  /** ISO date (YYYY-MM-DD or full ISO) when the order must ship by. */
  shipByDate?: string | null;
  /** Carrier tracking number when available. */
  trackingNumber?: string | null;
  /** HTTPS URL (or admin label route) for the shipping label PDF/image. */
  labelUrl?: string | null;
  /** Amount the buyer actually paid (cents); defaults to totalCents. */
  amountPaidCents: number;
  marketplaceFeeCents?: number | null;
  netCents?: number | null;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function pickString(
  record: Record<string, unknown>,
  keys: string[]
): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

export function hasAddressContent(address: OrderAddress | null | undefined): boolean {
  if (!address) return false;
  return Boolean(
    address.line1?.trim() ||
      address.line2?.trim() ||
      (address.city?.trim() &&
        (address.state?.trim() || address.postal_code?.trim())) ||
      address.postal_code?.trim()
  );
}

export function parseAddressFromRecord(
  record: Record<string, unknown>
): OrderAddress | null {
  const nested = isRecord(record.address) ? record.address : record;

  const line1 = pickString(nested, [
    "line1",
    "line_1",
    "addressLine1",
    "address_line1",
    "street",
    "street1",
    "address1",
  ]);
  const line2 = pickString(nested, [
    "line2",
    "line_2",
    "addressLine2",
    "address_line2",
    "street2",
    "address2",
  ]);
  const city = pickString(nested, ["city", "locality", "town"]);
  const state = pickString(nested, [
    "state",
    "region",
    "province",
    "administrative_area",
  ]);
  const postal_code = pickString(nested, [
    "postal_code",
    "postalCode",
    "zip",
    "zipCode",
    "postcode",
  ]);
  const country = pickString(nested, ["country", "countryCode"]) ?? "";

  const address: OrderAddress = {
    line1: line1 ?? "",
    line2: line2,
    city: city ?? "",
    state: state ?? "",
    postal_code: postal_code ?? "",
    country,
  };

  return hasAddressContent(address) ? address : null;
}

export function parseShippingFromRecord(
  record: Record<string, unknown>
): OrderShipping | null {
  const name = pickString(record, ["name", "recipient", "fullName", "full_name"]);
  const address = parseAddressFromRecord(record);

  if (!name && !address) return null;

  return {
    name: name ?? null,
    address,
  };
}

/** Best available ship-to from order metadata (shipping, billing, flat fields). */
export function resolveOrderShipping(metadata: unknown): OrderShipping | null {
  if (!isRecord(metadata)) return null;

  const candidates: unknown[] = [
    metadata.shipping,
    metadata.billing,
    metadata.shippingAddress,
    metadata.shipTo,
    metadata.customer,
  ];

  for (const candidate of candidates) {
    if (!isRecord(candidate)) continue;
    const parsed = parseShippingFromRecord(candidate);
    if (parsed && hasAddressContent(parsed.address)) {
      return parsed;
    }
  }

  return null;
}

/** Keep existing DB shipping when a new write would wipe it with null/empty. */
export function preferNonEmptyShipping(
  incoming: OrderShipping | null,
  existing: unknown
): OrderShipping | null {
  if (incoming && hasAddressContent(incoming.address)) {
    return incoming;
  }

  if (isRecord(existing)) {
    const parsed = parseShippingFromRecord(existing);
    if (parsed && hasAddressContent(parsed.address)) {
      return parsed;
    }
  }

  return incoming;
}

export function parseOrderMetadata(metadata: unknown): {
  orderNumber: string | null;
  customer: OrderCustomer | null;
  shipping: OrderShipping | null;
  lineItems: OrderLineItem[];
  paymentMethod: string | null;
  discountCode: string | null;
  creatorCode: string | null;
  creatorName: string | null;
  hasPreOrder: boolean;
  adminNotes: string | null;
  source: string;
  externalOrderId: string | null;
  externalOrderUrl: string | null;
  shipByDate: string | null;
  trackingNumber: string | null;
  labelUrl: string | null;
  amountPaidCents: number | null;
  marketplaceFeeCents: number | null;
  netCents: number | null;
} {
  if (!isRecord(metadata)) {
    return {
      orderNumber: null,
      customer: null,
      shipping: null,
      lineItems: [],
      paymentMethod: null,
      discountCode: null,
      creatorCode: null,
      creatorName: null,
      hasPreOrder: false,
      adminNotes: null,
      source: "voronyz.com",
      externalOrderId: null,
      externalOrderUrl: null,
      shipByDate: null,
      trackingNumber: null,
      labelUrl: null,
      amountPaidCents: null,
      marketplaceFeeCents: null,
      netCents: null,
    };
  }

  const orderNumber =
    typeof metadata.orderNumber === "string" ? metadata.orderNumber : null;

  const customer = isRecord(metadata.customer)
    ? {
        name: typeof metadata.customer.name === "string" ? metadata.customer.name : null,
        email: typeof metadata.customer.email === "string" ? metadata.customer.email : null,
        phone: typeof metadata.customer.phone === "string" ? metadata.customer.phone : null,
      }
    : null;

  const shipping = resolveOrderShipping(metadata);

  const lineItems: OrderLineItem[] = [];
  if (Array.isArray(metadata.lineItems)) {
    for (const raw of metadata.lineItems) {
      if (!isRecord(raw)) continue;
      lineItems.push({
        name: String(raw.name ?? raw.productName ?? "Item"),
        productName:
          typeof raw.productName === "string" ? raw.productName : undefined,
        productSlug:
          typeof raw.productSlug === "string" ? raw.productSlug : undefined,
        variantId: typeof raw.variantId === "string" ? raw.variantId : undefined,
        variantName:
          typeof raw.variantName === "string" ? raw.variantName : undefined,
        size: raw.size != null ? String(raw.size) : undefined,
        gender: typeof raw.gender === "string" ? raw.gender : undefined,
        sizeLabel:
          typeof raw.sizeLabel === "string"
            ? raw.sizeLabel
            : typeof raw.size_label === "string"
              ? raw.size_label
              : undefined,
        baseColor:
          typeof raw.baseColor === "string"
            ? raw.baseColor
            : typeof raw.color === "string"
              ? raw.color
              : undefined,
        secondaryColor:
          typeof raw.secondaryColor === "string" ? raw.secondaryColor : undefined,
        quantity: typeof raw.quantity === "number" ? raw.quantity : 1,
        amount: typeof raw.amount === "number" ? raw.amount : 0,
        image: typeof raw.image === "string" ? raw.image : undefined,
        studentName:
          typeof raw.studentName === "string" ? raw.studentName : undefined,
        isPreOrder: raw.isPreOrder === true,
      });
    }
  }

  const paymentMethod =
    typeof metadata.paymentMethod === "string" ? metadata.paymentMethod : null;

  const discountCodeRaw =
    typeof metadata.discountCode === "string" ? metadata.discountCode.trim() : "";
  const discountCode = discountCodeRaw ? discountCodeRaw : null;

  const creatorCodeRaw =
    typeof metadata.creatorCode === "string" ? metadata.creatorCode.trim() : "";
  const creatorCode = creatorCodeRaw ? creatorCodeRaw : null;
  const creatorNameRaw =
    typeof metadata.creatorName === "string" ? metadata.creatorName.trim() : "";
  const creatorName = creatorNameRaw ? creatorNameRaw : null;

  const hasPreOrder =
    metadata.hasPreOrder === true ||
    lineItems.some((item) => item.isPreOrder);

  const adminNotesRaw =
    typeof metadata.adminNotes === "string" ? metadata.adminNotes : "";
  const adminNotes = adminNotesRaw.trim() ? adminNotesRaw : null;

  const sourceRaw =
    typeof metadata.source === "string" ? metadata.source.trim().toLowerCase() : "";
  const source = sourceRaw || "voronyz.com";

  const externalOrderIdRaw =
    typeof metadata.externalOrderId === "string"
      ? metadata.externalOrderId.trim()
      : typeof metadata.external_order_id === "string"
        ? metadata.external_order_id.trim()
        : "";
  const externalOrderId = externalOrderIdRaw || null;

  const externalOrderUrlRaw =
    typeof metadata.externalOrderUrl === "string"
      ? metadata.externalOrderUrl.trim()
      : typeof metadata.external_order_url === "string"
        ? metadata.external_order_url.trim()
        : typeof metadata.sourceUrl === "string"
          ? metadata.sourceUrl.trim()
          : "";
  const externalOrderUrl =
    externalOrderUrlRaw && /^https?:\/\//i.test(externalOrderUrlRaw)
      ? externalOrderUrlRaw
      : null;

  const shipByDateRaw =
    typeof metadata.shipByDate === "string"
      ? metadata.shipByDate.trim()
      : typeof metadata.ship_by_date === "string"
        ? metadata.ship_by_date.trim()
        : typeof metadata.shipBy === "string"
          ? metadata.shipBy.trim()
          : "";
  const shipByDate = shipByDateRaw || null;

  const trackingNumberRaw =
    typeof metadata.trackingNumber === "string"
      ? metadata.trackingNumber.trim()
      : typeof metadata.tracking_number === "string"
        ? metadata.tracking_number.trim()
        : "";
  const trackingNumber = trackingNumberRaw || null;

  const labelUrlRaw =
    typeof metadata.labelUrl === "string"
      ? metadata.labelUrl.trim()
      : typeof metadata.label_url === "string"
        ? metadata.label_url.trim()
        : typeof metadata.shippingLabelUrl === "string"
          ? metadata.shippingLabelUrl.trim()
          : "";
  const labelUrl = labelUrlRaw || null;

  const amountPaidCents =
    typeof metadata.amountPaidCents === "number" &&
    Number.isFinite(metadata.amountPaidCents)
      ? Math.round(metadata.amountPaidCents)
      : typeof metadata.amount_paid_cents === "number" &&
          Number.isFinite(metadata.amount_paid_cents)
        ? Math.round(metadata.amount_paid_cents)
        : null;

  const marketplaceFeeCents =
    typeof metadata.marketplaceFeeCents === "number" &&
    Number.isFinite(metadata.marketplaceFeeCents)
      ? Math.round(metadata.marketplaceFeeCents)
      : null;

  const netCents =
    typeof metadata.netCents === "number" && Number.isFinite(metadata.netCents)
      ? Math.round(metadata.netCents)
      : null;

  return {
    orderNumber,
    customer,
    shipping,
    lineItems,
    paymentMethod,
    discountCode,
    creatorCode,
    creatorName,
    hasPreOrder,
    adminNotes,
    source,
    externalOrderId,
    externalOrderUrl,
    shipByDate,
    trackingNumber,
    labelUrl,
    amountPaidCents,
    marketplaceFeeCents,
    netCents,
  };
}

/** Map a Prisma order row (+ parsed metadata) into the admin list DTO. */
export function toAdminOrder(order: {
  id: string;
  status: string;
  currency: string;
  subtotalCents: number;
  totalCents: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  metadata: unknown;
}): AdminOrder {
  const parsed = parseOrderMetadata(order.metadata);
  const createdAt =
    typeof order.createdAt === "string"
      ? order.createdAt
      : order.createdAt.toISOString();
  const updatedAt =
    typeof order.updatedAt === "string"
      ? order.updatedAt
      : order.updatedAt.toISOString();
  return {
    id: order.id,
    status: order.status,
    currency: order.currency,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    createdAt,
    updatedAt,
    orderNumber: parsed.orderNumber,
    customer: parsed.customer,
    shipping: parsed.shipping,
    lineItems: parsed.lineItems,
    paymentMethod: parsed.paymentMethod,
    discountCode: parsed.discountCode,
    creatorCode: parsed.creatorCode,
    creatorName: parsed.creatorName,
    hasPreOrder: parsed.hasPreOrder,
    adminNotes: parsed.adminNotes,
    source: parsed.source,
    externalOrderId: parsed.externalOrderId,
    externalOrderUrl: parsed.externalOrderUrl,
    shipByDate: parsed.shipByDate,
    trackingNumber: parsed.trackingNumber,
    labelUrl: parsed.labelUrl,
    amountPaidCents: parsed.amountPaidCents ?? order.totalCents,
    marketplaceFeeCents: parsed.marketplaceFeeCents,
    netCents: parsed.netCents,
  };
}

export function formatShippingAddress(shipping: OrderShipping | null): string {
  if (!shipping || !hasAddressContent(shipping.address)) return "";

  const { address } = shipping;
  const cityLine = [address!.city, address!.state, address!.postal_code]
    .filter((p) => p?.trim())
    .join(", ")
    .replace(/,\s*,/g, ",")
    .trim();

  const lines = [
    shipping.name || "",
    address!.line1,
    address!.line2 || "",
    cityLine,
    address!.country,
  ].filter((line) => line && String(line).trim());

  return lines.join("\n");
}
