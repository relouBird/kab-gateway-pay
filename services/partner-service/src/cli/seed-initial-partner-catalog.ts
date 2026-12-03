import { NestFactory } from "@nestjs/core";
import { createInterface } from "node:readline";
import { AppModule } from "../app.module";
import { loadEnvironment } from "../config/environment";
import { CatalogService } from "../catalog/catalog.service";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function main(): Promise<void> {
  if (!process.stdin.isTTY) {
    throw new Error("Cette commande exige un terminal interactif.");
  }

  const createdBy = await prompt(
    "UUID de l'identité administratrice (celui affiché par auth:bootstrap) : ",
  );
  if (!uuidPattern.test(createdBy)) {
    throw new Error("L'identifiant fourni doit être un UUID valide.");
  }

  const confirmation = await prompt(
    "Tapez CREER pour créer le brouillon initial BetterPay (demo fictive, non publié) : ",
  );
  if (confirmation !== "CREER") {
    process.stdout.write("Annulé ; aucune modification effectuée.\n");
    return;
  }

  loadEnvironment();
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const result = await app
      .get(CatalogService)
      .bootstrapInitialDemoDraft(createdBy);
    if (result.created) {
      process.stdout.write(
        `Brouillon initial créé (${result.catalog.id}). Il n'est pas publié et ne constitue pas un partenaire opérationnel.\n`,
      );
      process.stdout.write(
        "Ajoutez les informations contractuelles et confirmez les capacités avant toute qualification ou publication.\n",
      );
    } else {
      const versionLabel =
        result.catalog.version === null
          ? result.catalog.status
          : `v${result.catalog.version} (${result.catalog.status})`;
      process.stdout.write(
        `Aucune modification : le catalogue ${versionLabel} existe déjà (${result.catalog.id}).\n`,
      );
    }
  } finally {
    await app.close();
  }
}

function prompt(label: string): Promise<string> {
  return new Promise((resolve) => {
    const readline = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    readline.question(label, (answer) => {
      readline.close();
      resolve(answer.trim());
    });
  });
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Initial catalog bootstrap failed."}\n`,
  );
  process.exitCode = 1;
});
