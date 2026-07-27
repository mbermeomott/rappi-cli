import { existsSync } from "fs";
import { join } from "path";
import { RappiConfigSchema, type RappiConfig } from "./schemas/config";
import { CONFIG_FILENAME, DEFAULT_COORDS } from "./constants";

const CONFIG_PATH = join(import.meta.dir, "..", CONFIG_FILENAME);

export async function loadConfig(): Promise<RappiConfig> {
  if (existsSync(CONFIG_PATH)) {
    const text = await Bun.file(CONFIG_PATH).text();
    const parsed = RappiConfigSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      throw new Error(`Invalid config: ${parsed.error.message}`);
    }
    return parsed.data;
  }

  if (process.env.RAPPI_TOKEN && process.env.RAPPI_DEVICE_ID) {
    const parsed = RappiConfigSchema.safeParse({
      token: process.env.RAPPI_TOKEN,
      deviceId: process.env.RAPPI_DEVICE_ID,
      lat: process.env.RAPPI_LAT ? Number(process.env.RAPPI_LAT) : DEFAULT_COORDS.lat,
      lng: process.env.RAPPI_LNG ? Number(process.env.RAPPI_LNG) : DEFAULT_COORDS.lng,
    });
    if (!parsed.success) {
      throw new Error(`Invalid env config: ${parsed.error.message}`);
    }
    return parsed.data;
  }

  throw new Error(
    `No config found. Run: bun run src/setup.ts <bearer-token> [lat] [lng], or set RAPPI_TOKEN and RAPPI_DEVICE_ID env vars.`
  );
}

export async function saveConfig(config: RappiConfig): Promise<void> {
  await Bun.write(CONFIG_PATH, JSON.stringify(config, null, 2));
}
