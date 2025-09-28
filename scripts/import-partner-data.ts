import path from 'path';
import fs from 'fs';
import XLSX from 'xlsx';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type NormalizedRecord = Record<string, unknown>;

const normalizeKey = (key: string): string =>
  key
    .replace(/\r?\n/g, ' ')
    .replace(/[_]+/g, ' ')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const normalizeRecord = (row: Record<string, unknown>): NormalizedRecord => {
  const normalized: NormalizedRecord = {};
  Object.entries(row).forEach(([key, value]) => {
    if (!key) {
      return;
    }
    const normKey = normalizeKey(key);
    if (!normKey) {
      return;
    }
    const existing = normalized[normKey];
    if (existing === undefined) {
      normalized[normKey] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      normalized[normKey] = [existing, value];
    }
  });
  return normalized;
};

const valueOf = (
  record: NormalizedRecord,
  key: string,
  index = 0,
): unknown => {
  const normalizedKey = normalizeKey(key);
  const value = record[normalizedKey];
  if (Array.isArray(value)) {
    return value[index];
  }
  return value;
};

const parseString = (value: unknown): string | null => {
  if (value === null || value === undefined) {
    return null;
  }
  const stringValue = String(value).trim();
  return stringValue.length ? stringValue : null;
};

const parseDate = (value: unknown): Date | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'number') {
    const decoded = XLSX.SSF.parse_date_code(value);
    if (!decoded) {
      return null;
    }
    return new Date(Date.UTC(decoded.y, (decoded.m ?? 1) - 1, decoded.d ?? 1));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const timestamp = Date.parse(trimmed);
    if (!Number.isNaN(timestamp)) {
      return new Date(timestamp);
    }
    const parts = trimmed.split(/[/-]/);
    if (parts.length === 3) {
      const [part1, part2, part3] = parts;
      const monthFirst = Number.parseInt(part1, 10);
      if (!Number.isNaN(monthFirst)) {
        return new Date(`${part1}/${part2}/${part3}`);
      }
    }
  }
  return null;
};

const parseDecimal = (value: unknown): string | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const sanitized = trimmed.replace(/[^0-9.,\-]/g, '');
    if (!sanitized) {
      return null;
    }
    const commaCount = (sanitized.match(/,/g) ?? []).length;
    const dotCount = (sanitized.match(/\./g) ?? []).length;
    let normalized = sanitized;
    if (commaCount && !dotCount) {
      normalized = sanitized.replace(/,/g, '.');
    } else {
      normalized = sanitized.replace(/,/g, '');
    }
    const numeric = Number.parseFloat(normalized);
    if (Number.isNaN(numeric)) {
      return null;
    }
    return numeric.toString();
  }
  return null;
};

const parseBoolean = (value: unknown): boolean | null => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  if (['true', 'yes', 'y', '1'].includes(normalized)) {
    return true;
  }
  if (['false', 'no', 'n', '0'].includes(normalized)) {
    return false;
  }
  return null;
};

const hasMeaningfulData = (record: NormalizedRecord): boolean =>
  Object.values(record).some((value) => {
    if (Array.isArray(value)) {
      return value.some((entry) => entry !== null && entry !== undefined && String(entry).trim().length);
    }
    return value !== null && value !== undefined && String(value).trim().length > 0;
  });

const readSheet = (workbook: XLSX.WorkBook, name: string): NormalizedRecord[] => {
  const sheet = workbook.Sheets[name];
  if (!sheet) {
    console.warn(`Sheet "${name}" not found in workbook.`);
    return [];
  }
  return XLSX.utils
    .sheet_to_json<Record<string, unknown>>(sheet, { defval: null, raw: true })
    .map(normalizeRecord)
    .filter(hasMeaningfulData);
};

const resolvePartnerAccountId = (
  partnerNumber: string | null,
  accountName: string | null,
  accountLookup: Map<string, string>,
  nameLookup: Map<string, string>,
): string | null => {
  if (partnerNumber) {
    const id = accountLookup.get(partnerNumber.toLowerCase());
    if (id) {
      return id;
    }
  }
  if (accountName) {
    const id = nameLookup.get(accountName.toLowerCase());
    if (id) {
      return id;
    }
  }
  return null;
};

const main = async () => {
  const cliPath = process.argv[2] ? path.resolve(process.argv[2]) : null;
  const candidatePaths = cliPath
    ? [cliPath]
    : [
        path.resolve(__dirname, '..', 'AMER_Partner Program_Hitachi_2025_OP.xlsx'),
        path.resolve(__dirname, '..', '..', 'AMER_Partner Program_Hitachi_2025_OP.xlsx'),
      ];

  const workbookPath = candidatePaths.find((candidate) => fs.existsSync(candidate));

  if (!workbookPath) {
    throw new Error(
      `Workbook not found. Checked locations: ${candidatePaths
        .map((candidate) => `"${candidate}"`)
        .join(', ')}`,
    );
  }

  const workbook = XLSX.readFile(workbookPath, { cellDates: false });

  await prisma.$transaction([
    prisma.opportunityInsight.deleteMany(),
    prisma.incentiveSubmission.deleteMany(),
    prisma.certification.deleteMany(),
    prisma.dealRegistrationReport.deleteMany(),
    prisma.partnerData.deleteMany(),
    prisma.registeredSeller.deleteMany(),
    prisma.dropdownEntry.deleteMany(),
    prisma.discoverExclusion.deleteMany(),
    prisma.partnerAccount.deleteMany(),
  ]);

  const partnerAccountSheets = ['AMER Partner Accounts', 'AMS Partner Acct 9.23.25'];
  const partnerAccountRecords = partnerAccountSheets.flatMap((sheetName) => readSheet(workbook, sheetName));

  for (const record of partnerAccountRecords) {
    const accountName = parseString(valueOf(record, 'Account Name'));
    if (!accountName) {
      continue;
    }

    const data = {
      createdDate: parseDate(valueOf(record, 'Created Date')),
      geo: parseString(valueOf(record, 'Geo')),
      city: parseString(valueOf(record, 'City')),
      stateProvince: parseString(valueOf(record, 'State/Province')),
      region: parseString(valueOf(record, 'Region')),
      district: parseString(valueOf(record, 'District')),
      country: parseString(valueOf(record, 'Country')),
      accountName,
      primaryDistributor: parseString(valueOf(record, 'Primary Distributor')),
      partnerNumber: parseString(valueOf(record, 'Partner Number')),
      accountType: parseString(valueOf(record, 'Type')),
      programLevel: parseString(valueOf(record, 'Program Level')),
      secondaryPartnerType: parseString(valueOf(record, 'Secondary Partner Type')),
      partnerManager: parseString(valueOf(record, 'Partner Manager')),
      accountId: parseString(valueOf(record, 'Account ID')),
      accountOwner: parseString(valueOf(record, 'Account Owner')),
      businessModel: parseString(valueOf(record, 'Business Model')),
      website: parseString(valueOf(record, 'Website')),
    };

    const uniqueByPartnerNumber = data.partnerNumber ? { partnerNumber: data.partnerNumber } : null;
    const uniqueByAccountId = data.accountId ? { accountId: data.accountId } : null;

    if (uniqueByPartnerNumber) {
      await prisma.partnerAccount.upsert({
        where: uniqueByPartnerNumber,
        create: data,
        update: data,
      });
    } else if (uniqueByAccountId) {
      await prisma.partnerAccount.upsert({
        where: uniqueByAccountId,
        create: data,
        update: data,
      });
    } else {
      await prisma.partnerAccount.create({ data });
    }
  }

  const accounts = await prisma.partnerAccount.findMany();
  const accountByPartnerNumber = new Map<string, string>();
  const accountByName = new Map<string, string>();
  accounts.forEach((account) => {
    if (account.partnerNumber) {
      accountByPartnerNumber.set(account.partnerNumber.toLowerCase(), account.id);
    }
    if (account.accountName) {
      accountByName.set(account.accountName.toLowerCase(), account.id);
    }
  });

  const registeredSellerRecords = readSheet(workbook, 'Registered Sellers');
  if (registeredSellerRecords.length) {
    await prisma.registeredSeller.createMany({
      data: registeredSellerRecords.map((record) => {
        const partnerNumber = parseString(valueOf(record, 'Partner Number'));
        const accountId = resolvePartnerAccountId(partnerNumber, null, accountByPartnerNumber, accountByName);
        return {
          partnerAccountId: accountId,
          partnerNumber,
          fullName: parseString(valueOf(record, 'Full Name')) ?? 'Unknown',
          companyName: parseString(valueOf(record, 'Company Name')),
          email: parseString(valueOf(record, 'Email')) ?? 'unknown@example.com',
          distributor: parseString(valueOf(record, 'Distribuidor')),
          country: parseString(valueOf(record, 'Country')),
          region: parseString(valueOf(record, 'Region')),
          registrationDate: parseDate(valueOf(record, 'Registration Date')),
          emailSent: parseString(valueOf(record, 'Email Sent')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const partnerDataRecords = readSheet(workbook, 'Partner Data July ');
  if (partnerDataRecords.length) {
    await prisma.partnerData.createMany({
      data: partnerDataRecords.map((record) => {
        const partnerNumber = parseString(valueOf(record, 'Partner Number'));
        const accountId = resolvePartnerAccountId(
          partnerNumber,
          parseString(valueOf(record, 'Account Name')),
          accountByPartnerNumber,
          accountByName,
        );
        return {
          partnerAccountId: accountId,
          createdDate: parseDate(valueOf(record, 'Created Date')),
          geo: parseString(valueOf(record, 'Geo')),
          city: parseString(valueOf(record, 'City')),
          stateProvince: parseString(valueOf(record, 'State/Province')),
          region: parseString(valueOf(record, 'Region')),
          district: parseString(valueOf(record, 'District')),
          country: parseString(valueOf(record, 'Country')),
          accountName: parseString(valueOf(record, 'Account Name')) ?? 'Unknown',
          primaryDistributor: parseString(valueOf(record, 'Primary Distributor')),
          partnerNumber,
          accountType: parseString(valueOf(record, 'Type')),
          programLevel: parseString(valueOf(record, 'Program Level')),
          secondaryPartnerType: parseString(valueOf(record, 'Secondary Partner Type')),
          partnerManager: parseString(valueOf(record, 'Partner Manager')),
          accountId: parseString(valueOf(record, 'Account ID')),
          accountOwner: parseString(valueOf(record, 'Account Owner')),
          businessModel: parseString(valueOf(record, 'Business Model')),
          website: parseString(valueOf(record, 'Website')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const dealReportSheets = ['DR Report July', 'DR Report Sept 24 25'];
  for (const sheetName of dealReportSheets) {
    const dealRecords = readSheet(workbook, sheetName);
    if (!dealRecords.length) {
      continue;
    }
    await prisma.dealRegistrationReport.createMany({
      data: dealRecords.map((record) => {
        const partnerAccountId = resolvePartnerAccountId(
          parseString(valueOf(record, 'Reseller PA Number')),
          parseString(valueOf(record, 'Account Name')),
          accountByPartnerNumber,
          accountByName,
        );
        return {
          partnerAccountId,
          reportName: sheetName,
          newAccountFlag: parseString(valueOf(record, 'New Acc Flag')),
          newPartnerFlag: parseString(valueOf(record, 'New Partner Flag')),
          accountName: parseString(valueOf(record, 'Account Name')),
          billToName: parseString(valueOf(record, 'Bill To Name')),
          resellerName: parseString(valueOf(record, 'Reseller Name')),
          opportunityName: parseString(valueOf(record, 'Opp Name')),
          forecastCategory: parseString(valueOf(record, 'Forecast Category')),
          netDiCurrency: parseDecimal(valueOf(record, '$ Net DI')),
          grossDiCurrency: parseDecimal(valueOf(record, '$ Gross DI')),
          netDiTransaction: parseDecimal(valueOf(record, 'Net DI (TRX)')),
          grossDiTransaction: parseDecimal(valueOf(record, 'Gross DI (TRX)')),
          currency: parseString(valueOf(record, 'Currency')),
          partnerSourcedType: parseString(valueOf(record, 'Partner Sourced Type')),
          dealRegistrationNumber: parseString(valueOf(record, 'Deal Reg Number')),
          dealRegistrationStatus: parseString(valueOf(record, 'Deal Reg Status')),
          opportunityOwner: parseString(valueOf(record, 'Opp Owner')),
          createdBy: parseString(valueOf(record, 'Created By')),
          createdByName: parseString(valueOf(record, 'Created By Name')),
          createdByRoleType: parseString(valueOf(record, 'Created By Role Type')),
          createdDate: parseDate(valueOf(record, 'Created Date')),
          opportunityType: parseString(valueOf(record, 'Opp Type')),
          opportunityId: parseString(valueOf(record, 'Opp ID')),
          quoted: parseBoolean(valueOf(record, 'Quoted')),
          primaryQuote: parseString(valueOf(record, 'Primary Quote')),
          quoteStatus: parseString(valueOf(record, 'Quote Status')),
          revenueRecognitionTrigger: parseString(valueOf(record, 'Rev Rec Trigger')),
          fiscalPeriod: parseString(valueOf(record, 'Fiscal Period')),
          fiscalYear: parseString(valueOf(record, 'Fiscal Year')),
          billDate: parseDate(valueOf(record, 'Bill Date')),
          bookDate: parseDate(valueOf(record, 'Book Date')),
          partnerManagerComments: parseString(valueOf(record, 'Partner Manager Comments')),
          comments: parseString(valueOf(record, 'Comments')),
          nextStep: parseString(valueOf(record, 'Next Step')),
          geo: parseString(valueOf(record, 'Geo')),
          region: parseString(valueOf(record, 'Region')),
          district: parseString(valueOf(record, 'District')),
          subDistrict: parseString(valueOf(record, 'SubDistrict')),
          country: parseString(valueOf(record, 'Country')),
          accountSegment: parseString(valueOf(record, 'Acc Segment')),
          accountRecordType: parseString(valueOf(record, 'Acc Record Type')),
          accountServiceType: parseString(valueOf(record, 'Acc Service Type')),
          billToPartnerNumber: parseString(valueOf(record, 'Bill To PA Number')),
          billToPartnerType: parseString(valueOf(record, 'Bill To Partner Type')),
          billToSecondaryType: parseString(valueOf(record, 'Bill To Secondary Type')),
          billToServiceType: parseString(valueOf(record, 'Bill To Service Type')),
          resellerPartnerNumber: parseString(valueOf(record, 'Reseller PA Number')),
          resellerPrimaryType: parseString(valueOf(record, 'Reseller Primary Type')),
          resellerSecondaryType: parseString(valueOf(record, 'Reseller Secondary Type')),
          resellerServiceType: parseString(valueOf(record, 'Reseller Service Type')),
          externalOpportunityId: parseString(valueOf(record, 'Opp ID', 1)) ?? parseString(valueOf(record, 'Opp ID 1')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const dropdownEntries = readSheet(workbook, 'Drop-down data');
  if (dropdownEntries.length) {
    await prisma.dropdownEntry.createMany({
      data: dropdownEntries.map((record) => ({
        region: parseString(valueOf(record, 'Region')),
        category: parseString(valueOf(record, 'Categories')),
        appointmentStatus: parseString(valueOf(record, 'Appointment Status')),
        incentiveAmount: parseDecimal(valueOf(record, 'Incentive Amount')),
        partnerNotified: parseString(valueOf(record, 'Partner Notified')),
        incentivePaid: parseString(valueOf(record, 'Incentive Paid')),
        required1099: parseString(valueOf(record, '1099 Required')),
        sent1099: parseString(valueOf(record, '1099 Sent')),
      })),
      skipDuplicates: true,
    });
  }

  const discoverRecords = readSheet(workbook, 'Discover CAN NOT PARTICIPATE');
  if (discoverRecords.length) {
    await prisma.discoverExclusion.createMany({
      data: discoverRecords.map((record) => ({
        createdDate: parseDate(valueOf(record, 'Created Date')),
        geo: parseString(valueOf(record, 'Geo')),
        city: parseString(valueOf(record, 'City')),
        stateProvince: parseString(valueOf(record, 'State/Province')),
        region: parseString(valueOf(record, 'Region')),
        district: parseString(valueOf(record, 'District')),
        country: parseString(valueOf(record, 'Country')),
        accountName: parseString(valueOf(record, 'Account Name')) ?? 'Unknown',
        primaryDistributor: parseString(valueOf(record, 'Primary Distributor')),
        partnerNumber: parseString(valueOf(record, 'Partner Number')),
        accountType: parseString(valueOf(record, 'Type')),
        programLevel: parseString(valueOf(record, 'Program Level')),
        secondaryPartnerType: parseString(valueOf(record, 'Secondary Partner Type')),
        partnerManager: parseString(valueOf(record, 'Partner Manager')),
        accountId: parseString(valueOf(record, 'Account ID')),
        accountOwner: parseString(valueOf(record, 'Account Owner')),
      })),
      skipDuplicates: true,
    });
  }

  const certificationSheets = ['Certs Latam June', 'Cert LATAM August'];
  for (const sheetName of certificationSheets) {
    const certificationRecords = readSheet(workbook, sheetName);
    if (!certificationRecords.length) {
      continue;
    }
    await prisma.certification.createMany({
      data: certificationRecords.map((record) => {
        const affiliationCode = parseString(valueOf(record, 'Affiliation Code'));
        const partnerAccountId = resolvePartnerAccountId(
          affiliationCode,
          parseString(valueOf(record, 'Company Name')),
          accountByPartnerNumber,
          accountByName,
        );
        return {
          partnerAccountId,
          firstName: parseString(valueOf(record, 'First Name')) ?? 'Unknown',
          lastName: parseString(valueOf(record, 'Last Name')) ?? 'Unknown',
          companyEmail: parseString(valueOf(record, 'Company Email')) ?? 'unknown@example.com',
          affiliationGroup: parseString(valueOf(record, 'Affiliation Group')),
          affiliation: parseString(valueOf(record, 'Affiliation')),
          affiliationCode,
          alternateEmail: parseString(valueOf(record, 'Alternate Email')),
          companyName: parseString(valueOf(record, 'Company Name')),
          addressState: parseString(valueOf(record, 'Address 1 State')),
          addressCountry: parseString(valueOf(record, 'Address 1 Country Name')),
          addressRegion: parseString(valueOf(record, 'Address 1 Region')),
          examCode: parseString(valueOf(record, 'Exam Code')),
          certificationName: parseString(valueOf(record, 'Cert Name')),
          certificationActiveDate: parseDate(valueOf(record, 'Cert Active Date')),
          certificationExpirationDate: parseDate(valueOf(record, 'Cert Expiration Date')),
          status: parseString(valueOf(record, 'Status')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const incentiveRecords = readSheet(workbook, 'New Report Format ');
  if (incentiveRecords.length) {
    await prisma.incentiveSubmission.createMany({
      data: incentiveRecords.map((record) => {
        const partnerNumber = parseString(valueOf(record, 'Partner Number'));
        const partnerAccountId = resolvePartnerAccountId(
          partnerNumber,
          parseString(valueOf(record, 'Partner Company Name')),
          accountByPartnerNumber,
          accountByName,
        );
        return {
          partnerAccountId,
          quarter: parseString(valueOf(record, 'Quarter')),
          claimDate: parseDate(valueOf(record, 'Claim Date')),
          partnerNumber,
          partnerSellerFullName: parseString(valueOf(record, 'Partner Seller Full Name')),
          partnerCompanyName: parseString(valueOf(record, 'Partner Company Name')),
          email: parseString(valueOf(record, 'Email')),
          distributor: parseString(valueOf(record, 'Distributor')),
          country: parseString(valueOf(record, 'Country')),
          region: parseString(valueOf(record, 'Region')),
          category: parseString(valueOf(record, 'Category')),
          categoryStatus: parseString(valueOf(record, 'Category Status')),
          statusDate: parseDate(valueOf(record, 'Status Date')),
          endUserAccountName: parseString(valueOf(record, 'End User Account Name')),
          attachOk: parseString(valueOf(record, 'Attach - OK')),
          hitachiOk: parseString(valueOf(record, 'Hitachi- OK')),
          attachComments: parseString(valueOf(record, 'Attach Comments')),
          hitachiComments: parseString(valueOf(record, 'Hitachi Comments')),
          incentiveAmount: parseDecimal(valueOf(record, 'Incentive  Amount')),
          partnerNotified: parseString(valueOf(record, 'Partner Notified')),
          incentivePaid: parseString(valueOf(record, 'Incentive Paid')),
          required1099: parseString(valueOf(record, '1099 Required')),
          sent1099: parseString(valueOf(record, '1099 Sent')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const opportunitySheets: Array<{ name: string; region: string | null }> = [
    { name: 'Opp_USA_CA', region: 'USA/CA' },
    { name: 'Opp_LATAM', region: 'LATAM' },
  ];

  for (const { name: sheetName, region } of opportunitySheets) {
    const opportunityRecords = readSheet(workbook, sheetName);
    if (!opportunityRecords.length) {
      continue;
    }
    await prisma.opportunityInsight.createMany({
      data: opportunityRecords.map((record) => {
        const partnerNumber = parseString(valueOf(record, 'Partner Number'));
        const partnerAccountId = resolvePartnerAccountId(
          partnerNumber,
          parseString(valueOf(record, 'Company Name')),
          accountByPartnerNumber,
          accountByName,
        );
        return {
          partnerAccountId,
          sheetName,
          region: region ?? parseString(valueOf(record, 'Region')),
          quarter: parseString(valueOf(record, 'Q1')) ?? parseString(valueOf(record, 'Quarter')),
          partnerNumber,
          fullName: parseString(valueOf(record, 'Full Name')),
          companyName: parseString(valueOf(record, 'Company Name')),
          email: parseString(valueOf(record, 'Email')),
          distributor: parseString(valueOf(record, 'Distribuidor')),
          country: parseString(valueOf(record, 'Country')),
          category: parseString(valueOf(record, 'Category')),
          opportunityInfo: parseString(valueOf(record, 'Opp Information')),
          giftAmount: parseDecimal(valueOf(record, 'Gift Amount')),
          attachOk: parseString(valueOf(record, 'Attach - OK')),
          hitachiOk: parseString(valueOf(record, 'Hitachi- OK')),
          status: parseString(valueOf(record, 'Status')),
          attachComments: parseString(valueOf(record, 'Attach Comments')),
          hitachiComments: parseString(valueOf(record, 'Hitachi Comments')),
        };
      }),
      skipDuplicates: true,
    });
  }

  const summary = {
    partnerAccounts: await prisma.partnerAccount.count(),
    registeredSellers: await prisma.registeredSeller.count(),
    partnerData: await prisma.partnerData.count(),
    dealRegistrations: await prisma.dealRegistrationReport.count(),
    dropdownEntries: await prisma.dropdownEntry.count(),
    discoverExclusions: await prisma.discoverExclusion.count(),
    certifications: await prisma.certification.count(),
    incentives: await prisma.incentiveSubmission.count(),
    opportunities: await prisma.opportunityInsight.count(),
  };

  console.log('Import completed:', summary);
};

main()
  .catch((error) => {
    console.error('Failed to import partner data.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
