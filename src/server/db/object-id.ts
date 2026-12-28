import { ObjectId } from "mongodb";
import { BadRequestError } from "@/server/http/errors";

const HEX_OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function parseObjectId(
  id: string,
  code = "INVALID_OBJECT_ID"
): ObjectId {
  if (!HEX_OBJECT_ID_REGEX.test(id)) {
    throw new BadRequestError(
      code,
      "Format ObjectId tidak valid (harus 24 karakter hex)."
    );
  }
  return new ObjectId(id);
}

export function isObjectIdHex(value: string): boolean {
  return HEX_OBJECT_ID_REGEX.test(value);
}
