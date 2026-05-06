import { db } from "@workspace/db";
import { citiesTable, lignesTable, arretsTable, horairesTable, usersTable } from "@workspace/db";
import { hashPassword } from "./auth";
import { logger } from "./logger";

const DEFAULT_HORAIRES = [
  "05:00", "06:00", "07:00", "08:00", "09:00", "10:00",
  "11:00", "12:00", "13:00", "14:00", "15:00", "16:00",
  "17:00", "18:00", "19:00", "20:00", "21:00", "22:00",
];

const DATA: Record<string, Array<{ numero: string; nom: string; variante: string | null; itineraire: string[] }>> = {
  "Ouagadougou": [
    { numero: "1", nom: "Karpala - Terminus Naba Koom", variante: null, itineraire: ["Station SOGEL B","Palais de justice","Lycée Thomas Sankara","Clinique KASSAM","Pharmacie magnificat","Station FAMA","SOGEL B ancien terminus","District sanitaire de Bogodogo","SIAO","Maison de la Femme","Hôpital pédiatrique","Av. Charles de Gaulle","SP/CNLS","OST","Av de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siége","Maison du peuple","Terminus Naba Koom"] },
    { numero: "2", nom: "Yamtenga - Terminus Naba Koom", variante: null, itineraire: ["Yamtenga (lycée communal)","Katre Yare","Mairie de Bogodogo","Village artisanal de Ouagadougou","District sanitaire de Bogodogo","DR SONABEL","Ouaga inter","Rondpoint de la patte d'Oie","AV Basawarga","Château du Mogho Naba","Station OILYBIA","Grande mosquée de Ouaga","L'église Central des assemblés de DIEU","Terminus Naba Koom"] },
    { numero: "2B", nom: "Balkuy - Terminus Naba Koom", variante: null, itineraire: ["Balkuy","Trame d'accueil Ouaga 2000","Camp Baba SY","IAM Ouaga 2000","Echangeur du Sud","DR SONABEL","Plan Burkina","PETROFA ZAD","Gare Rahimo","Clinique Sandof","Saint Camille","Alimentation la surface","Marché de Zogona","Zone du Bois","CHU Yalagado","SP/CNLS","OST","Av. de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "3", nom: "Bissighin - Terminus zone des écoles", variante: null, itineraire: ["DRB Bissighin","Carrefour Rimkieta","Kilwin","Echangeur du nord","Marché de baskuy","Kolog naba","Staf Larlé","Place de la nation","Maison du peuple","Rondpoint des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "4", nom: "Sandogo - Terminus zone des écoles", variante: null, itineraire: ["Sandogo","Alimentation bon Samaritin","Boulangerie wend konta","ONEA siège (pissy)","SONABHY","Echangeur de l'ouest","Station TOTAL Gounghin","Maison de retraite Antoine Nanga","DR LONAB","Ecole nationale de la Police","ESCO IGES","Service de passports","Place de la Nation","Maison du peuple","Rond-point des Nation Unies","DG police nationale","Terminus Zone des écoles"] },
    { numero: "4B", nom: "Zagtouli - Terminus zone des écoles", variante: null, itineraire: ["Maison des jeunes Zagtouli","Mairie de Boulmiougou","ONEA siège (Pissy)","SONABHY","Echangeur de l'Ouest","Marché de Gounghin","Eglise AD","Service des passports","Place de la Nation","Maison du peuple","Rond-point des Nations Unies","DG Police Nationale","Terminus Zone des écoles"] },
    { numero: "5", nom: "Sigui Yaar de Bargo - Terminus Naba Koom", variante: null, itineraire: ["Sigui Yaar de Bargo","Station ORYX Signonghin","Carrefour Saaba","Marché de Bendogo","Echangeur de l'Est","Gare de l'Est","ENAREF","CHU Yalagado OUEDRAOGO","SP/CNLS","OST","Av. de l'indépendance","Trésor public","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "5B", nom: "Terminus One School (Saaba) - Terminus Naaba Koom", variante: null, itineraire: ["Terminus One school","Barrage de Kaongo","CSPS de Saaba","Marché de Saaba","Préfecture de Saaba","Lycée Privé Elisa","Station OTAM","RN4","Marché de Benogo","Echangeur de l'Est","Hôpital Yalgado","Naba Koom"] },
    { numero: "6", nom: "Koulweoguin - Terminus Naba Koom", variante: null, itineraire: ["Château d'eau de Koulwéoghin","Marché de Tanghin","Collège Protestant","Carrefour Sœur Josephine (Barrage N°2)","SONABEL","Paspanga","Avenue de la liberté (av. 56)","PPI","ONATEL","Av. de la Nation","Terminus Naba Koom"] },
    { numero: "9", nom: "Saaba - Terminus Naba koom", variante: null, itineraire: ["Mairie de Saaba","Marché de Saaba","Marché de Taabtenga","Station OTAM","Musée National","Maison de la Femme","Jardin Simporé","Pharmacie Trinité","Boinsé Yaar","Archevéché","Clinique Philadelphie","Trésor public","Av. de l'indépendance","DG Police Nationale","SONAPOST siège","Maison du peuple","Terminus Naba Koom"] },
    { numero: "10", nom: "CHU de Tengandogo - Terminus zone des écoles", variante: null, itineraire: ["CHU de Tengandogo","Cimétière route de Saponé","Rond-point de la Patte-d'Oie","Station OTAM Paaglayiri","Mosquée Saha","Ecole des Télécommunications","Marché de Naab Raaga","Lycée Bambata","Lycée Marien N'Gouabi","Place de la Nation","Maison du peuple","Rond-point des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "12", nom: "Bonheur ville - Terminus zone des écoles", variante: null, itineraire: ["Rond-point de la Transition","75ème anniversaire","Savane FM","Station PETROFA Cissin","Lycée Mixte de Gounghin","Stade Réné MONORY","Terrain du Mogho Naba","Cathédrale","Hôtel de ville","SOBCA","Rond-point des Nations Unies","DG Police nationale","Terminus Zone des écoles"] },
    { numero: "15", nom: "Naaba Koom - Terminus Belle Ville", variante: null, itineraire: ["NK","AV. Mgr Thevenoud","Stade municipal","Terrain Mogho Naaba","Naab Raaga","Mosquée Saha","CNSS","Rond point des Tensoba (Patte d'oie)","Feu tricolore Cité ASECNA","Cité ASECNA","Lycée Trikouni","Rondpoint Faso Kosam","Lycée Benaja","Château ONEA","SOMOUF Oil","Station Shell","CEB Ouaga 6","Terminus Belle ville (Watinoma)"] },
    { numero: "16", nom: "Bassinko - Terminus Naba Koom", variante: null, itineraire: ["Terminus central NK","Echangeur du Nord","Lycée Municipal de Ouagadougou","Cité AZIMMO","Lycée Avé Maria","Marché de bétail","RN2","Eau maman (Tronçon cités de Bassinko)"] },
    { numero: "17", nom: "Boassa - Terminus zone des écoles", variante: null, itineraire: ["Boassa","Sandogo","Alimentation bon Samaritin","Boulangerie wend konta","ONEA siège (pissy)","SONABHY","Echangeur de l'ouest","Station TOTAL Gounghin","Maison de retraite Antoine Nanga","DR LONAB","Ecole nationale de la Police","ESCO IGES","service de passports","Place de la Nation","Maison du peuple","rond-point des Nation Unies","DG police nationale","Terminus Zone des écoles"] },
    { numero: "Intercommunale", nom: "Ouagadougou - Koubri", variante: null, itineraire: ["Marché de Koubri","Mairie de Koubri","Collège Saint Antoine","Ecole de Kiendpalgo","Château d'eau de Balkuy","Village Nongtaaba","Total Trame d'accueil Ouaga 2000","Camp Baba SY","CCVA","Gare routière"] },
    { numero: "Intercommunale", nom: "Ouagadougou - Ziniaré", variante: null, itineraire: ["Terminus de Ziniaré","CHR de Ziniaré","Bangrin","Nongana","Commune de Loumbila","Cité Wendpanga","Nioko II","Rond point Kossodo","SOTRACO siège","Hôtel sopatel","CHU Yalgado OUEDRAOGO","SP/CNLS","AV de l'indépendance","Trésor public","DG Police National","SONAPOST","Rond-point des Nations Unies","Maison du peuple","Terminus Naba Koom"] },
  ],
  "Bobo Dioulasso": [
    { numero: "1", nom: "Terminus Cité universitaire de Belleville - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Cité universitaire de Belleville (CROUB)","Lycée national","Conseil régional des haut bassins","Av. André Kambou","Av. Djibril Viinama","Acart ville sud","Caisse populaire colsama","Marché de fruits","Commissariat de l'arrondissement 6","Av Pepin Malbherb","BCEAO","CHU Sourou SANOU","Av de la nation"] },
    { numero: "2", nom: "Terminus station oryx route de Ouaga - place Tiéfo Amoro", variante: null, itineraire: ["Terminus station oryx route de Ouaga","Avenue de l'union Européenne","Place de la femme","Boulevard de l'indépendance","Place du paysan","Monument de la CAF"] },
    { numero: "3", nom: "Terminus Station Petro Sar - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Station Petro Sar (Route de Bama)","Cité Bobo 2010","Avenue du cinquantenaire","Boulevard de l'Indépendance","Poste Hamdalaye","Avenue de l'Unité"] },
    { numero: "5", nom: "Terminus Dépôt pharmaceutique de Farako Ba - Place Tiéfo Amoro", variante: null, itineraire: ["Terminus Dépôt pharmaceutique de Farako Ba","Centre Agricole Polyvalent de Matourkou","Avenue Sangoulé LAMIZANA","Avenue de l'Indépendance","Rondpoint de la Nation","Avenue de la Nation (LONAB)","DR SONABEL"] },
    { numero: "9", nom: "Terminus marché du 22 - Zone des écoles", variante: null, itineraire: ["Terminus marché du 22","Amphi du 22","SNC","Boulevard de l'indépendance","CMA de DO","Aprosar","Plateau de yeguere","Station SKI","Club SONABEL Accart ville sud","Mosquée d'hamdalaye","Tiéfo Amoro","Av de la nation","Place de la nation","Av. Charles DE GAULLES","Restaurant Orphée","LOC","Terminus Dafra auto-école (zone des écoles)"] },
  ],
  "Koudougou": [
    { numero: "1", nom: "Terminus Cité des forces vives - Université Norbert ZONGO", variante: null, itineraire: ["Terminus Cité des forces vives","Gouvernorat","Place de la Nation","Hôtel BenebSouka","SONAPOST","Mairie","Pharmacie Kuilgnooré","Hôtel administratif","Terminus central","Université Norbert ZONGO"] },
    { numero: "3", nom: "Terminus Goundi - Terminus Gare routière", variante: null, itineraire: ["Terminus Goundi (route de Dédougou)","Cité BAZIE","Université de Koudougou","Terminus central","Hôtel administratif","Pharmacie Kuilgnooré","SONABEL","Hôtel de ville","ENSP","SONAPOST","Palais Maurice YAMEOGO","BICIA B","Hôtel BenebSouka","Banque BDU Koudougou","Terminus Gare routière"] },
    { numero: "5", nom: "Terminus RTB - Terminus site de concassage de granite", variante: null, itineraire: ["Terminus RTB (route de Réo)","Lycée professionnel Maurice YAMEOGO","Rondpoint marché quartier Bourkina","Hôtel Ramongwendé","Terminus central","Hôtel administratif","Pharmacie Kuilgnooré","SONABEL","Mairie","ENSP","SONAPOST","UBA","Police nationale","Station ELIKAN","OilLybia","Collège St Joseph MOUKASSA","CCVA","Terminus site de concassage de granite"] },
  ],
  "Ouahigouya": [
    { numero: "LO1", nom: "Terminus Wend Pouiré - Collège privé Vénégré", variante: null, itineraire: ["Terminus Wend Pouiré","Lycée Yadéga","Le grand marché","La place de la nation","Le collège sainte marie","La chambre de commerce","Le CHU de Ouahigouya"] },
    { numero: "LSE1", nom: "Terminus université de Ouahigouya - Place de la nation", variante: null, itineraire: ["Terminus université de Ouahigouya","Station April oil","La gare routière","La cathédrale","Coris Bank","L'agence Moov Africa"] },
    { numero: "LSE2", nom: "Terminus ENEP - Place de la nation", variante: null, itineraire: ["Terminus ENEP","Lycée professionnel de ouahigouya","Le lycée Yamwaya","La SONAGESS","Le gouvernorat"] },
  ],
};

export async function seedDatabase(): Promise<void> {
  const existing = await db.select().from(citiesTable).limit(1);
  if (existing.length > 0) {
    logger.info("Database already seeded, skipping");
    return;
  }

  logger.info("Seeding database with SOTRACO data...");

  for (const [cityName, lignes] of Object.entries(DATA)) {
    const [city] = await db.insert(citiesTable).values({ name: cityName }).returning();

    for (const ligne of lignes) {
      const [insertedLigne] = await db.insert(lignesTable).values({
        numero: ligne.numero,
        nom: ligne.nom,
        variante: ligne.variante,
        cityId: city.id,
      }).returning();

      for (let i = 0; i < ligne.itineraire.length; i++) {
        await db.insert(arretsTable).values({
          ligneId: insertedLigne.id,
          nom: ligne.itineraire[i],
          ordre: i + 1,
        });
      }

      for (let i = 0; i < DEFAULT_HORAIRES.length; i++) {
        await db.insert(horairesTable).values({
          ligneId: insertedLigne.id,
          heure: DEFAULT_HORAIRES[i],
          ordre: i + 1,
        });
      }
    }
  }

  await db.insert(usersTable).values({
    email: "admin@moovy.bf",
    name: "Admin MOOVY",
    passwordHash: hashPassword("Admin@2026!"),
    role: "admin",
  });

  logger.info("Database seeded successfully");
}
