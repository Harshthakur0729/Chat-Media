import CryptoJS from "crypto-js";

const SECRET_KEY = import.meta.env.VITE_SECRET_KEY;
// Encrypt Message
export const encryptMessage = (plainText) => {
  if (!plainText) return "";

  try {
    const iv = CryptoJS.lib.WordArray.random(16);
    const encrypted = CryptoJS.AES.encrypt(
      plainText,
      CryptoJS.enc.Hex.parse(SECRET_KEY),
      {
        iv: iv,
        mode: CryptoJS.mode.CTR,
        padding: CryptoJS.pad.NoPadding,
      }
    );

    return iv.toString(CryptoJS.enc.Hex) + ":" + encrypted.toString();
  } catch (error) {
    console.error("Encryption Error:", error);
    return plainText;
  }
};



// Decrypt Message

export const decryptMessage = (encryptedText) => {
  if (!encryptedText || typeof encryptedText !== "string" || !encryptedText.includes(":")) {
    return encryptedText;
  }

  try {
    const parts = encryptedText.split(":");
    const iv = CryptoJS.enc.Hex.parse(parts[0]);
    const encryptedData = parts[1];

    const decrypted = CryptoJS.AES.decrypt(
      encryptedData,
      CryptoJS.enc.Hex.parse(SECRET_KEY),
      {
        iv: iv,
        mode: CryptoJS.mode.CTR,
        padding: CryptoJS.pad.NoPadding,
      }
    );

    return decrypted.toString(CryptoJS.enc.Utf8) || encryptedText;
  } catch (error) {
    return encryptedText;
  }
};