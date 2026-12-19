import { readdirSync } from 'node:fs';
import { join } from 'node:path';
/** Numbered screens live one level down, grouped by business area: app/screens/<area>/<ID>-<name>. */
export function screenFolders(root) {
    const screens = join(root, 'app/screens');
    return readdirSync(screens, { withFileTypes: true })
        .filter((area) => area.isDirectory() && !['catalogue', 'shared'].includes(area.name))
        .flatMap((area) =>
            readdirSync(join(screens, area.name), { withFileTypes: true })
                .filter((entry) => entry.isDirectory() && /^A\d+-/.test(entry.name))
                .map((entry) => ({
                    area: area.name,
                    name: entry.name,
                    path: join(screens, area.name, entry.name),
                })),
        )
        .sort((a, b) => a.name.localeCompare(b.name));
}
