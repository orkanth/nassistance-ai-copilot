import { Injectable } from "@nestjs/common";

export interface PiiMaskResult {
  maskedText: string;
  detectedTypes: string[];
  redactionCount: number;
}

@Injectable()
export class PiiMaskingService {
  private readonly patterns: ReadonlyArray<{
    type: string;
    regex: RegExp;
    token: string;
  }> = [
    // South African 13-digit ID number
    { type: "SA_ID_NUMBER", regex: /\b\d{13}\b/g, token: "<SA_ID_NUMBER>" },
    // Passport numbers (keyword-anchored to avoid false positives on normal alphanumeric codes)
    {
      type: "PASSPORT_NUMBER",
      regex:
        /\b(passport(?:\s*(?:no\.?|number|#))?\s*(?:is\s+|[:=-]\s*)?)([A-Z]{1,2}\d{6,9}|\d{7,9})\b/gi,
      token: "$1<PASSPORT_NUMBER>",
    },
    // Card / long account numbers (10–16 digits, optional spaces or hyphens)
    {
      type: "BANK_ACCOUNT_OR_CARD",
      regex: /\b(?:\d[ -]?){10,16}\b/g,
      token: "<BANK_ACCOUNT>",
    },
    // Email addresses
    {
      type: "EMAIL",
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      token: "<EMAIL>",
    },
    // South African phone numbers (+27 or 0 followed by 9 digits)
    {
      type: "PHONE_NUMBER",
      regex: /(?:\+27|0)[6-8]\d{8}\b/g,
      token: "<PHONE_NUMBER>",
    },
  ];

  mask(input: string): PiiMaskResult {
    let maskedText = input;
    const detected = new Set<string>();
    let redactionCount = 0;

    for (const { type, regex, token } of this.patterns) {
      const matches = maskedText.match(regex);
      if (matches?.length) {
        detected.add(type);
        redactionCount += matches.length;
        maskedText = maskedText.replace(regex, token);
      }
    }

    return {
      maskedText,
      detectedTypes: Array.from(detected),
      redactionCount,
    };
  }
}
