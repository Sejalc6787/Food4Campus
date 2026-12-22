import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface ResearchResponseRecord {
  id: string;
  submittedAt: string;
  campus: string;
  studentYear: string;
  orderingFrequency: string;
  typicalBudget: string;
  topPainPoints: string[];
  groupOrderingInterest: string;
  preferredImprovement: string;
  willingnessToUse: string;
  notes?: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "campus-research-responses.json");

async function readResponses(): Promise<ResearchResponseRecord[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeResponses(records: ResearchResponseRecord[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
}

export async function GET() {
  const responses = await readResponses();
  return NextResponse.json({
    success: true,
    count: responses.length,
    responses,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ResearchResponseRecord>;
    if (
      !body.campus?.trim() ||
      !body.studentYear?.trim() ||
      !body.orderingFrequency?.trim() ||
      !body.typicalBudget?.trim() ||
      !body.groupOrderingInterest?.trim() ||
      !body.willingnessToUse?.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete all required survey fields." },
        { status: 400 }
      );
    }

    const record: ResearchResponseRecord = {
      id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      submittedAt: new Date().toISOString(),
      campus: body.campus.trim(),
      studentYear: body.studentYear.trim(),
      orderingFrequency: body.orderingFrequency.trim(),
      typicalBudget: body.typicalBudget.trim(),
      topPainPoints: Array.isArray(body.topPainPoints)
        ? body.topPainPoints.map(String).filter(Boolean)
        : [],
      groupOrderingInterest: body.groupOrderingInterest.trim(),
      preferredImprovement: (body.preferredImprovement || "").trim(),
      willingnessToUse: body.willingnessToUse.trim(),
      notes: body.notes?.trim() || undefined,
    };

    const existing = await readResponses();
    existing.unshift(record);
    await writeResponses(existing);

    return NextResponse.json(
      { success: true, response: record, count: existing.length },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid survey submission payload." },
      { status: 400 }
    );
  }
}
