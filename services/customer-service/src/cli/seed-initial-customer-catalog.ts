import { NestFactory } from '@nestjs/core';
import { createInterface } from 'node:readline';
import { AppModule } from '../app.module';
import { loadEnvironment } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { seedInitialCustomerCatalogDraft } from '../customer/initial-customer-catalog';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function main(): Promise<void> {
  if (!process.stdin.isTTY) {
    throw new Error('Cette commande exige un terminal interactif.');
  }

  const createdBy = await prompt(
    "UUID de l'identité administratrice (celui affiché par auth:bootstrap) : ",
  );
  if (!uuidPattern.test(createdBy)) {
    throw new Error('L’identifiant fourni doit être un UUID valide.');
  }

  const confirmation = await prompt(
    'Tapez CREER pour créer le brouillon v1 avec trois champs obligatoires, sans pièce jointe : ',
  );
  if (confirmation !== 'CREER') {
    process.stdout.write('Annulé ; aucune modification effectuée.\n');
    return;
  }

  loadEnvironment();
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const result = await seedInitialCustomerCatalogDraft(
      app.get(PrismaService),
      createdBy,
    );
    if (result.created) {
      process.stdout.write(
        `Brouillon de catalogue v${result.catalog.version} créé (${result.catalog.id}). Il n'est pas publié.\n`,
      );
      process.stdout.write(
        'Après validation métier, publiez-le depuis le back-office avec le step-up.\n',
      );
    } else {
      process.stdout.write(
        `Aucune modification : le catalogue v${result.catalog.version} existe déjà (${result.catalog.status}).\n`,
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
    `${error instanceof Error ? error.message : 'Initial catalog bootstrap failed.'}\n`,
  );
  process.exitCode = 1;
});
