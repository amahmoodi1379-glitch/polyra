import { normalizeMobile } from "@/lib/phone";
import { db } from "@/server/db";
import { engineNumber } from "@/server/settings/read";
import { seedSettings } from "../../scripts/seed/settings";
import { E2E_ADMINS } from "./database";

/**
 * Fresh database for the browser tests: every table emptied, settings seeded, the admin accounts and a French
 * word with its sentence, as the content packs bring them (the panel only watches since 3 Dec 2026).
 */
async function main() {
  const rows = await db.$queryRawUnsafe<{ tablename: string }[]>(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'",
  );
  const list = rows.map((row) => `"public"."${row.tablename}"`).join(", ");
  if (list) await db.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);

  await seedSettings(db);
  const sessionLength = await engineNumber("session.default_length");
  for (const phone of Object.values(E2E_ADMINS)) {
    await db.user.create({
      data: { phone: normalizeMobile(phone)!, session_length_min: sessionLength, is_admin: true, admin_language: "fr" },
    });
  }
  await forkWithSentence();
}

/** A French B2 word with a practice sentence made only for it, as a word and sentence from the content packs (flexible.spec finds the word in the full backup). */
async function forkWithSentence() {
  const fork = await db.word.create({
    data: { language: "fr", code: "fourchette", lemma: "fourchette", pos: "noun", gender: "f", level: "B2", meaning_fa: "چنگال" },
  });
  const text = "La fourchette est sale.";
  const sentence = await db.sentence.create({
    data: {
      language: "fr",
      text,
      translation_fa: "چنگال کثیف است.",
      text_hash: text,
      level: "B2",
      words: {
        create: ["La", "fourchette", "est", "sale"].map((surface, position) => {
          const start = text.indexOf(surface);
          return { position, surface, spans: [[start, start + surface.length]], kind: "word" as const, ...(surface === "fourchette" ? { word_id: fork.id } : {}) };
        }),
      },
    },
  });
  await db.sentenceTarget.create({
    data: {
      language: "fr",
      sentence_id: sentence.id,
      target_type: "word",
      target_id: fork.id,
      marked_text: "La [fourchette] est sale.",
      accepted: ["fourchette"],
      distractors: ["chaise", "porte", "table"],
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
