import { prisma } from '../index';
import { v4 as uuid } from 'uuid';

interface GejalaInput {
  gejalaId: string;
  cfUser: number;
}

interface RuleMatch {
  ruleId: string;
  kerusakanId: string;
  cfCombine: number;
  cfFinal: number;
  matchedGejalas: string[];
}

export class ForwardChainingEngine {
  /**
   * Run forward chaining inference
   * @param diagnosaId - ID of the diagnosa to process
   * @returns Array of diagnosa results
   */
  async run(diagnosaId: string): Promise<RuleMatch[]> {
    // Get diagnosa with selected gejalas
    const diagnosa = await prisma.diagnosa.findUnique({
      where: { id: diagnosaId },
      include: {
        gejalas: {
          include: { gejala: true },
        },
      },
    });

    if (!diagnosa) {
      throw new Error('Diagnosa tidak ditemukan');
    }

    const selectedGejalas: GejalaInput[] = diagnosa.gejalas.map((dg) => ({
      gejalaId: dg.gejalaId,
      cfUser: dg.cfUser,
    }));

    // Get all active rules with their gejalas
    const rules = await prisma.ruleForward.findMany({
      where: { isActive: true },
      include: {
        gejalaItems: {
          include: { gejala: true },
          orderBy: { urutan: 'asc' },
        },
        kerusakan: true,
      },
    });

    const results: RuleMatch[] = [];

    // Process each rule
    for (const rule of rules) {
      const matchResult = this.evaluateRule(rule, selectedGejalas);

      if (matchResult && matchResult.cfFinal >= rule.minCF) {
        results.push({
          ruleId: rule.id,
          kerusakanId: rule.kerusakanId,
          cfCombine: matchResult.cfCombine,
          cfFinal: matchResult.cfFinal,
          matchedGejalas: matchResult.matchedGejalas,
        });
      }
    }

    // Sort by CF final descending
    results.sort((a, b) => b.cfFinal - a.cfFinal);

    // Combine results for same kerusakan (take highest CF)
    const kerusakanMap = new Map<string, RuleMatch>();
    for (const result of results) {
      const existing = kerusakanMap.get(result.kerusakanId);
      if (!existing || result.cfFinal > existing.cfFinal) {
        kerusakanMap.set(result.kerusakanId, result);
      }
    }

    const finalResults = Array.from(kerusakanMap.values());
    finalResults.sort((a, b) => b.cfFinal - a.cfFinal);

    // Save results to database
    for (let i = 0; i < finalResults.length; i++) {
      const result = finalResults[i];
      await prisma.diagnosaResult.create({
        data: {
          id: uuid(),
          diagnosaId,
          kerusakanId: result.kerusakanId,
          ruleForwardId: result.ruleId,
          cfCombine: result.cfCombine,
          cfFinal: result.cfFinal,
          ranking: i + 1,
        },
      });
    }

    return finalResults;
  }

  /**
   * Evaluate a single rule against selected gejalas
   */
  private evaluateRule(
    rule: {
      id: string;
      operator: string;
      gejalaItems: Array<{
        gejalaId: string;
        cfPakar: number;
        gejala: { bobot: number };
      }>;
    },
    selectedGejalas: GejalaInput[]
  ): { cfCombine: number; cfFinal: number; matchedGejalas: string[] } | null {
    const matchedGejalas: string[] = [];
    const cfValues: number[] = [];

    // Check each gejala in the rule
    for (const ruleGejala of rule.gejalaItems) {
      const selectedGejala = selectedGejalas.find(
        (sg) => sg.gejalaId === ruleGejala.gejalaId
      );

      if (selectedGejala) {
        matchedGejalas.push(ruleGejala.gejalaId);

        // Calculate CF for this gejala: CF(H,E) = CF(User) * CF(Pakar)
        const cfGejala = selectedGejala.cfUser * ruleGejala.cfPakar;
        cfValues.push(cfGejala * ruleGejala.gejala.bobot);
      }
    }

    // If no gejalas matched, return null
    if (matchedGejalas.length === 0) {
      return null;
    }

    // Calculate combined CF based on operator
    let cfCombine: number;

    if (rule.operator === 'AND') {
      // For AND: All gejalas should match, use minimum CF
      if (matchedGejalas.length < rule.gejalaItems.length) {
        // Not all gejalas matched, but we can still give partial result
        // Penalize based on how many are missing
        const matchRatio = matchedGejalas.length / rule.gejalaItems.length;
        cfCombine = Math.min(...cfValues) * matchRatio;
      } else {
        cfCombine = Math.min(...cfValues);
      }
    } else {
      // For OR: Use CF combination formula
      // CF(CF1, CF2) = CF1 + CF2 * (1 - CF1)
      cfCombine = cfValues.reduce((acc, cf) => {
        return acc + cf * (1 - acc);
      }, 0);
    }

    // Normalize CF to 0-1 range
    cfCombine = Math.min(1, Math.max(0, cfCombine));

    // Calculate final CF (can add additional factors here)
    const cfFinal = cfCombine;

    return {
      cfCombine,
      cfFinal,
      matchedGejalas,
    };
  }

  /**
   * Get explanation for a diagnosa result
   */
  async getExplanation(diagnosaResultId: string): Promise<string> {
    const result = await prisma.diagnosaResult.findUnique({
      where: { id: diagnosaResultId },
      include: {
        diagnosa: {
          include: {
            gejalas: {
              include: { gejala: true },
            },
          },
        },
        kerusakan: true,
        ruleForward: {
          include: {
            gejalaItems: {
              include: { gejala: true },
            },
          },
        },
      },
    });

    if (!result) {
      return 'Hasil diagnosa tidak ditemukan';
    }

    const selectedGejalaIds = result.diagnosa.gejalas.map((dg) => dg.gejalaId);
    const matchedGejalas = result.ruleForward?.gejalaItems.filter((item) =>
      selectedGejalaIds.includes(item.gejalaId)
    );

    let explanation = `Berdasarkan gejala yang dipilih:\n`;

    matchedGejalas?.forEach((item, index) => {
      const diagnosaGejala = result.diagnosa.gejalas.find(
        (dg) => dg.gejalaId === item.gejalaId
      );
      explanation += `${index + 1}. ${item.gejala.nama} (CF User: ${diagnosaGejala?.cfUser.toFixed(2)}, CF Pakar: ${item.cfPakar.toFixed(2)})\n`;
    });

    explanation += `\nSistem menyimpulkan kemungkinan kerusakan:\n`;
    explanation += `"${result.kerusakan.nama}" dengan tingkat kepastian ${(result.cfFinal * 100).toFixed(1)}%\n`;

    if (result.kerusakan.penyebab) {
      explanation += `\nKemungkinan penyebab: ${result.kerusakan.penyebab}`;
    }

    if (result.kerusakan.dampak) {
      explanation += `\nDampak jika tidak ditangani: ${result.kerusakan.dampak}`;
    }

    return explanation;
  }
}

/**
 * Backward Chaining Engine for solution retrieval
 */
export class BackwardChainingEngine {
  /**
   * Get solutions for a kerusakan
   */
  async getSolutions(kerusakanId: string) {
    const solutions = await prisma.solusiKerusakan.findMany({
      where: { kerusakanId },
      include: {
        solusi: {
          include: {
            langkahSolusis: {
              orderBy: { urutan: 'asc' },
            },
          },
        },
      },
      orderBy: { prioritas: 'asc' },
    });

    return solutions.map((sk) => sk.solusi);
  }

  /**
   * Get solutions for diagnosa results
   */
  async getSolutionsForDiagnosa(diagnosaId: string) {
    const results = await prisma.diagnosaResult.findMany({
      where: { diagnosaId },
      include: {
        kerusakan: {
          include: {
            solusiKerusakans: {
              include: {
                solusi: {
                  include: {
                    langkahSolusis: {
                      orderBy: { urutan: 'asc' },
                    },
                  },
                },
              },
              orderBy: { prioritas: 'asc' },
            },
          },
        },
      },
      orderBy: { ranking: 'asc' },
    });

    return results.map((result) => ({
      kerusakan: result.kerusakan,
      cfFinal: result.cfFinal,
      solutions: result.kerusakan.solusiKerusakans.map((sk) => sk.solusi),
    }));
  }
}
