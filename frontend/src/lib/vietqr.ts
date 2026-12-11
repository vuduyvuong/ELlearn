/**
 * Local NAPAS 247 VietQR (EMVCo MPM) payload builder.
 * Scanning the resulting QR in any Vietnamese banking app (MB, VCB, TCB, ACB, BIDV, TPBank, Momo, etc.)
 * automatically opens the 24/7 transfer screen with Bank, Account Number, Amount, and Transfer Note pre-filled.
 */

const BANK_BIN_MAP: Record<string, string> = {
  MB: "970422",
  MBBANK: "970422",
  VCB: "970436",
  VIETCOMBANK: "970436",
  TCB: "970407",
  TECHCOMBANK: "970407",
  ACB: "970416",
  BIDV: "970418",
  ICB: "970415",
  VIETINBANK: "970415",
  TPB: "970423",
  TPBANK: "970423",
  VPB: "970432",
  VPBANK: "970432",
  STB: "970403",
  SACOMBANK: "970403",
  VBA: "970405",
  AGRIBANK: "970405",
  VIB: "970441",
  HDB: "970437",
  HDBANK: "970437",
  MSB: "970426",
  OCB: "970448",
  SHB: "970443",
  EIB: "970431",
  EXIMBANK: "970431",
  SEAB: "970440",
  SEABANK: "970440",
  LPB: "970449",
  LPBANK: "970449",
  ABB: "970425",
  ABBANK: "970425",
  BAB: "970409",
  BACABANK: "970409",
  NAB: "970428",
  NAMABANK: "970428",
  NCB: "970419",
  PVCOMBANK: "970412",
  KLB: "970452",
  KIENLONGBANK: "970452",
  BVB: "970454",
  VIETCAPITALBANK: "970454",
  TIMO: "963388",
  CAKE: "546034",
  UBANK: "546035",
};

function tlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${tag}${len}${value}`;
}

export function sanitizeVietQrNote(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9 ._-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 75);
}

export function resolveBankBin(bankCodeOrBin: string): string | null {
  const key = bankCodeOrBin.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^\d{6}$/.test(key)) return key;
  return BANK_BIN_MAP[key] ?? null;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildVietQrPayload(params: {
  bankCode: string;
  accountNo: string;
  amountVnd?: number;
  note?: string;
}): string | null {
  const bin = resolveBankBin(params.bankCode);
  const accountNo = params.accountNo.trim().replace(/\s+/g, "");
  if (!bin || !accountNo) return null;

  const beneficiary = tlv("00", bin) + tlv("01", accountNo);
  const merchantAccountInfo =
    tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");

  const amount =
    params.amountVnd && Number.isFinite(params.amountVnd) && params.amountVnd > 0
      ? Math.round(params.amountVnd)
      : 0;

  const cleanNote = params.note ? sanitizeVietQrNote(params.note) : "";

  const parts = [
    tlv("00", "01"),
    tlv("01", amount > 0 ? "12" : "11"),
    tlv("38", merchantAccountInfo),
    tlv("53", "704"),
    ...(amount > 0 ? [tlv("54", String(amount))] : []),
    tlv("58", "VN"),
    ...(cleanNote ? [tlv("62", tlv("08", cleanNote))] : []),
  ];

  const bodyWithoutCrc = `${parts.join("")}6304`;
  return `${bodyWithoutCrc}${crc16Ccitt(bodyWithoutCrc)}`;
}
