export interface EncryptedData {
    iv: string;
    content: string;
    authTag: string;
}
export declare const encrypt: (text: string, password: string) => EncryptedData;
export declare const decrypt: (encrypted: EncryptedData, password: string) => string;
//# sourceMappingURL=crypto.d.ts.map