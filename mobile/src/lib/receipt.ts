import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

export type ReceiptImage = { base64: string; mediaType: "image/jpeg" };

/**
 * Take a photo or pick one, then shrink it (max 1600px wide, JPEG) so it uploads fast
 * and stays well under the 5 MB limit. Returns null if the user cancels.
 */
export async function pickReceiptImage(source: "camera" | "library"): Promise<ReceiptImage | null> {
  if (source === "camera") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error("Camera access is off. Allow it in Settings, or upload a photo instead.");
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: false };
  const res = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;

  const asset = res.assets[0];
  const resize = asset.width && asset.width > 1600 ? [{ resize: { width: 1600 } }] : [];
  const out = await manipulateAsync(asset.uri, resize, { compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new Error("Couldn't read that photo. Try another one.");
  return { base64: out.base64, mediaType: "image/jpeg" };
}
