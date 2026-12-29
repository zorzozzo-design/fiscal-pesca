import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../orla.js';
import '../normas.js';
const { checar, multaReferencia, LOCAIS } = globalThis.Normas;

const cfg = { camarao: { inicio: '2026-01-23', fim: '2026-06-21' } };
const ab = extra => ({ area: 'tramandai', localTipo: 'Outra lagoa da bacia', data: '2026-10-25T10:00', embarcacao: 'Nenhuma', categoria: 'Profissional',
  petrechos: [], pescado: [], ...extra });
const pet = (tipo, x = {}) => ({ tipo, malhaMm: null, comprimentoM: null, alturaM: null, rgpTralha: '', qtd: 1, ...x });
const regras = (a, c = cfg) => checar(a, c).map(m => m.regra);
const tem = (a, r, c) => regras(a, c).includes(r);

test('R02: rede de espera na bacia com malha abaixo de 80 mm', () => {
  assert.ok(tem(ab({ petrechos: [pet('Rede de emalhe', { malhaMm: 70 })] }), 'R02'));
  assert.ok(!tem(ab({ petrechos: [pet('Rede de emalhe', { malhaMm: 80 })] }), 'R02'));
});

test('R03: Lagoa Tramandaí exige 90 mm e até 500 m, no lugar da R02', () => {
  const l = 'Lagoa Tramandaí';
  assert.deepEqual(regras(ab({ localTipo: l, petrechos: [pet('Rede de emalhe', { malhaMm: 85 })] })), ['R03']);
  assert.ok(tem(ab({ localTipo: l, petrechos: [pet('Rede de emalhe', { malhaMm: 90, comprimentoM: 600 })] }), 'R03'));
  assert.ok(!tem(ab({ localTipo: l, petrechos: [pet('Rede de emalhe', { malhaMm: 90, comprimentoM: 500 })] }), 'R03'));
});

test('R04: rede de espera em rio, canal ou foz', () => {
  assert.ok(tem(ab({ localTipo: 'Rio, canal ou foz', petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R04'));
  assert.ok(!tem(ab({ localTipo: 'Rio, canal ou foz', petrechos: [pet('Linha e anzol')] }), 'R04'));
});

test('R05: arrasto de qualquer tipo na bacia', () => {
  assert.ok(tem(ab({ petrechos: [pet('Rede de arrasto')] }), 'R05'));
  assert.ok(!tem(ab({ area: 'outras', petrechos: [pet('Rede de arrasto')] }), 'R05'));
});

test('R06: tarrafa de peixe abaixo de 60 mm', () => {
  assert.ok(tem(ab({ petrechos: [pet('Tarrafa', { malhaMm: 50 })] }), 'R06'));
  assert.ok(!tem(ab({ petrechos: [pet('Tarrafa', { malhaMm: 60 })] }), 'R06'));
  assert.ok(!tem(ab({ petrechos: [pet('Tarrafa de camarão', { malhaMm: 25 })] }), 'R06'));
});

test('R07: aviãozinho fora do Armazém, malha abaixo de 25 mm ou mais de 10 redes', () => {
  const a = 'Laguna do Armazém';
  assert.ok(!tem(ab({ localTipo: a, data: '2026-03-01T10:00', petrechos: [pet('Aviãozinho', { malhaMm: 25, qtd: 10 })] }), 'R07'));
  assert.ok(tem(ab({ localTipo: 'Lagoa Tramandaí', data: '2026-03-01T10:00', petrechos: [pet('Aviãozinho', { malhaMm: 25 })] }), 'R07'));
  assert.ok(tem(ab({ localTipo: a, data: '2026-03-01T10:00', petrechos: [pet('Aviãozinho', { malhaMm: 20 })] }), 'R07'));
  assert.ok(tem(ab({ localTipo: a, data: '2026-03-01T10:00', petrechos: [pet('Aviãozinho', { malhaMm: 25, qtd: 11 })] }), 'R07'));
});

test('R08: camarão fora da temporada; temporada de outro ano fica amarela', () => {
  const camarao = { especie: 'Camarão-rosa', kg: 5 };
  assert.ok(!tem(ab({ data: '2026-03-01T10:00', pescado: [camarao] }), 'R08'));
  const fora = checar(ab({ data: '2026-07-01T10:00', pescado: [camarao] }), cfg).find(m => m.regra === 'R08');
  assert.equal(fora.nivel, 'vermelho');
  assert.ok(tem(ab({ data: '2026-07-01T10:00', petrechos: [pet('Tarrafa de camarão', { malhaMm: 25 })] }), 'R08'));
  assert.equal(checar(ab({ data: '2027-02-01T10:00', pescado: [camarao] }), cfg).find(m => m.regra === 'R08').nivel, 'amarelo');
});

test('R09: bagre de 15/12 a 31/03', () => {
  const bagre = { especie: 'Bagre', kg: 2 };
  assert.ok(tem(ab({ data: '2026-12-20T10:00', pescado: [bagre] }), 'R09'));
  assert.ok(tem(ab({ data: '2026-03-31T10:00', pescado: [bagre] }), 'R09'));
  assert.ok(!tem(ab({ data: '2026-04-01T10:00', pescado: [bagre] }), 'R09'));
});

test('R10: locais proibidos da IN 17, com as exceções de cada artigo', () => {
  const L = LOCAIS.tramandai;
  const barra = L.find(l => l.startsWith('Canal da Barra'));
  const ponte = L.find(l => l.startsWith('Sobre a ponte'));
  const faixa = L.find(l => l.startsWith('Faixa de 150 m'));
  assert.ok(tem(ab({ localTipo: barra, petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R10'));
  assert.ok(!tem(ab({ localTipo: barra, petrechos: [pet('Linha e anzol')] }), 'R10')); // INI 7/2013
  assert.ok(!tem(ab({ localTipo: ponte, petrechos: [pet('Linha e anzol')] }), 'R10'));
  assert.ok(tem(ab({ localTipo: ponte, petrechos: [pet('Tarrafa', { malhaMm: 60 })] }), 'R10'));
  assert.ok(!tem(ab({ localTipo: faixa, petrechos: [pet('Tarrafa', { malhaMm: 60 })] }), 'R10'));
  assert.ok(tem(ab({ localTipo: faixa, petrechos: [pet('Rede de emalhe', { malhaMm: 90 })] }), 'R10'));
});

test('R11: mar, exemplar abaixo do tamanho mínimo fica amarelo', () => {
  const r = checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', pescado: [{ especie: 'Tainha', kg: 3, menorCm: 30 }] }), cfg).find(m => m.regra === 'R11');
  assert.equal(r.nivel, 'amarelo');
  assert.match(r.texto, /35 cm/);
  assert.ok(!tem(ab({ area: 'mar', pescado: [{ especie: 'Tainha', kg: 3, menorCm: 35 }] }), 'R11'));
  assert.ok(!tem(ab({ pescado: [{ especie: 'Tainha', kg: 3, menorCm: 20 }] }), 'R11')); // lagoa: ponto em aberto
});

test('R12: emalhe no mar fora de 70 a 140 mm, acima de 4 m de altura ou sem RGP na tralha', () => {
  const mar = x => ab({ area: 'mar', localTipo: 'Praia (desembarcado)', petrechos: [pet('Rede de emalhe', { malhaMm: 100, alturaM: 3, rgpTralha: 'Sim', ...x })] });
  assert.ok(!tem(mar({}), 'R12'));
  assert.ok(tem(mar({ malhaMm: 60 }), 'R12'));
  assert.ok(tem(mar({ malhaMm: 150 }), 'R12'));
  assert.ok(tem(mar({ alturaM: 5 }), 'R12'));
  assert.ok(tem(mar({ rgpTralha: 'Não' }), 'R12'));
});

test('R13: emalhe por barco motorizado a menos de 1 milha', () => {
  const r = x => ab({ area: 'mar', petrechos: [pet('Rede de emalhe', { malhaMm: 100 })], ...x });
  assert.ok(tem(r({ embarcacao: 'Motorizada', localTipo: 'Embarcado até 1 milha da costa' }), 'R13'));
  assert.ok(!tem(r({ embarcacao: 'A remo', localTipo: 'Embarcado até 1 milha da costa' }), 'R13'));
  assert.ok(!tem(r({ embarcacao: 'Motorizada', localTipo: 'Embarcado além de 1 milha' }), 'R13'));
});

test('R14: arrasto motorizado no mar', () => {
  assert.ok(tem(ab({ area: 'mar', embarcacao: 'Motorizada', petrechos: [pet('Rede de arrasto')] }), 'R14'));
  assert.ok(!tem(ab({ area: 'mar', embarcacao: 'Nenhuma', petrechos: [pet('Rede de arrasto')] }), 'R14'));
});

test('R15: barra fora de Tramandaí de 15/03 a 15/08, só tarrafa', () => {
  const r = (data, tipo) => ab({ area: 'mar', localTipo: 'Barra ou desembocadura (fora de Tramandaí)', data, petrechos: [pet(tipo, { malhaMm: 100 })] });
  assert.ok(tem(r('2026-05-01T10:00', 'Rede de emalhe'), 'R15'));
  assert.ok(!tem(r('2026-05-01T10:00', 'Tarrafa'), 'R15'));
  assert.ok(!tem(r('2026-09-01T10:00', 'Rede de emalhe'), 'R15'));
});

test('R16: piracema nas outras águas, de 1º/11 a 31/01: só anzol e até 5 kg', () => {
  const r = (data, tipo, kg) => ab({ area: 'outras', localTipo: 'Lagoa ou rio', data, petrechos: [pet(tipo)], pescado: [{ especie: 'Traíra', kg }] });
  assert.ok(tem(r('2026-11-10T10:00', 'Tarrafa', 1), 'R16'));
  assert.ok(tem(r('2027-01-31T10:00', 'Linha e anzol', 6), 'R16'));
  assert.ok(!tem(r('2026-11-10T10:00', 'Linha e anzol', 5), 'R16'));
  assert.ok(!tem(r('2026-10-31T10:00', 'Tarrafa', 20), 'R16'));
});

test('R17: amador acima da cota (10 kg em lagoa e estuário, 15 kg no mar)', () => {
  const r = (area, kg) => ab({ area, categoria: 'Amador', petrechos: [pet('Linha e anzol')], pescado: [{ especie: 'Corvina', kg }] });
  assert.ok(tem(r('tramandai', 10.5), 'R17'));
  assert.ok(!tem(r('tramandai', 10), 'R17'));
  assert.ok(tem(r('mar', 16), 'R17'));
  assert.ok(!tem(r('mar', 15), 'R17'));
  assert.ok(!tem(ab({ categoria: 'Profissional', pescado: [{ especie: 'Corvina', kg: 50 }] }), 'R17'));
});

test('cada motivo traz norma e enquadramento', () => {
  for (const m of checar(ab({ petrechos: [pet('Rede de arrasto')] }), cfg)) {
    assert.ok(m.norma && m.enquadramento && m.texto, m.regra);
  }
});

test('multa de referência: mínimo do artigo mais R$ 20 por quilo', () => {
  assert.deepEqual(multaReferencia([{ nivel: 'vermelho', artigo: 35 }], 12.5), { artigo: 35, minimo: 950 });
  assert.deepEqual(multaReferencia([{ nivel: 'vermelho', artigo: 37 }], 10), { artigo: 37, minimo: 500 });
  assert.deepEqual(multaReferencia([{ nivel: 'vermelho', artigo: 37 }, { nivel: 'vermelho', artigo: 35 }], 0), { artigo: 35, minimo: 700 });
  assert.equal(multaReferencia([{ nivel: 'amarelo', artigo: 35 }], 10), null);
});

const est = extra => ab({ area: 'patos', localTipo: 'Estuário', data: '2026-11-10T10:00', ...extra });

test('R18: estuário, rede de espera abaixo de 100 mm; 140 com bagre; 40 só com peixe-rei', () => {
  assert.ok(tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 90 })] }), 'R18'));
  assert.ok(!tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R18'));
  assert.ok(tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 120 })], pescado: [{ especie: 'Bagre', kg: 5 }] }), 'R18'));
  assert.ok(!tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 45 })], pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), 'R18'));
  assert.ok(!tem(ab({ petrechos: [pet('Rede de emalhe', { malhaMm: 90 })] }), 'R18'));
});

test('R19: estuário, rede de saco ou aviãozinho abaixo de 24 mm ou mais de 10 redes', () => {
  const e = x => est({ data: '2026-03-10T10:00', petrechos: [pet('Rede de saco', { malhaMm: 24, qtd: 10, ...x })] });
  assert.ok(!tem(e({}), 'R19'));
  assert.ok(tem(e({ malhaMm: 20 }), 'R19'));
  assert.ok(tem(e({ qtd: 11 }), 'R19'));
});

test('R20 e R21: estuário, arrasto e embarcação acima de 12 m', () => {
  assert.ok(tem(est({ petrechos: [pet('Rede de arrasto')] }), 'R20'));
  assert.ok(tem(est({ embarcacao: 'Motorizada', comprimentoEmbM: 13 }), 'R21'));
  assert.ok(!tem(est({ embarcacao: 'Motorizada', comprimentoEmbM: 12 }), 'R21'));
});

test('R22: estuário, mais de 1.830 m de rede de espera', () => {
  assert.ok(tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 100, comprimentoM: 1000, qtd: 2 })] }), 'R22'));
  assert.ok(!tem(est({ petrechos: [pet('Rede de emalhe', { malhaMm: 100, comprimentoM: 900, qtd: 2 })] }), 'R22'));
});

test('R23: estuário, calendário por espécie', () => {
  const e = (data, especie) => est({ data, pescado: [{ especie, kg: 5 }] });
  assert.ok(!tem(e('2026-11-10T10:00', 'Tainha'), 'R23'));
  assert.ok(tem(e('2026-07-10T10:00', 'Tainha'), 'R23'));
  assert.ok(tem(e('2026-03-10T10:00', 'Corvina'), 'R23'));
  assert.ok(!tem(e('2026-02-10T10:00', 'Corvina'), 'R23'));
  assert.ok(tem(e('2026-12-10T10:00', 'Bagre'), 'R23'));
  assert.ok(!tem(e('2026-04-10T10:00', 'Bagre'), 'R23'));
  assert.ok(tem(e('2026-06-10T10:00', 'Camarão-rosa'), 'R23'));
  assert.ok(!tem(e('2026-03-10T10:00', 'Camarão-rosa'), 'R23'));
});

test('R24: estuário, camarão-rosa abaixo de 9 cm fica amarelo', () => {
  const r = checar(est({ data: '2026-03-10T10:00', pescado: [{ especie: 'Camarão-rosa', kg: 2, menorCm: 8 }] }), cfg).find(m => m.regra === 'R24');
  assert.equal(r.nivel, 'amarelo');
  assert.ok(!tem(est({ data: '2026-03-10T10:00', pescado: [{ especie: 'Camarão-rosa', kg: 2, menorCm: 9 }] }), 'R24'));
});

test('R25 e R26: Lagoa do Peixe e barra do Mampituba sempre pedem conferência', () => {
  assert.equal(checar(ab({ area: 'peixe', localTipo: 'Lagoa do Peixe' }), cfg).find(m => m.regra === 'R25').nivel, 'amarelo');
  assert.equal(checar(ab({ area: 'mampituba', localTipo: 'Barra do Mampituba até a Figueirinha' }), cfg).find(m => m.regra === 'R26').nivel, 'amarelo');
});

test('piracema não vale no estuário, na Lagoa do Peixe nem na barra do Mampituba', () => {
  for (const area of ['patos', 'peixe', 'mampituba']) assert.ok(!tem(ab({ area, petrechos: [pet('Tarrafa')] }), 'R16'), area);
});

test('R27: espécie ameaçada é vermelho em qualquer local e época', () => {
  const peixe = especie => ({ especie, kg: 1, menorCm: null });
  for (const area of ['tramandai', 'patos', 'outras', 'mar', 'peixe'])
    for (const sp of ['Bagre-branco', 'Bagre (Genidens planifrons)', 'Miraguaia', 'Garoupa-verdadeira', 'Peixe-rei (Odontesthes bicudo)']) {
      const r = checar(ab({ area, data: '2026-07-10T10:00', pescado: [peixe(sp)] }), cfg).find(m => m.regra === 'R27');
      assert.equal(r?.nivel, 'vermelho', `${sp} em ${area}`);
      assert.match(r.norma, /15\.223/);
    }
});

test('R27: bagre, garoupa, cação e raia sem espécie pedem conferência; peixe-rei comum não', () => {
  const nivel = sp => checar(ab({ pescado: [{ especie: sp, kg: 1 }] }), cfg).find(m => m.regra === 'R27')?.nivel;
  for (const sp of ['Bagre (espécie não identificada)', 'Garoupa', 'Cação', 'Raia', 'Viola']) assert.equal(nivel(sp), 'amarelo', sp);
  for (const sp of ['Peixe-rei', 'Tainha', 'Jundiá']) assert.equal(nivel(sp), undefined, sp);
});

test('R28: IN 43/2004 nas outras águas, o ano todo', () => {
  const out = x => ab({ area: 'outras', localTipo: 'Lagoa ou rio', data: '2026-07-10T10:00', ...x });
  const nivel = a => checar(a, cfg).filter(m => m.regra === 'R28').map(m => m.nivel);
  assert.deepEqual(nivel(out({ petrechos: [pet('Rede de emalhe', { malhaMm: 60 })] })), ['vermelho']);
  assert.deepEqual(nivel(out({ petrechos: [pet('Rede de emalhe', { malhaMm: 70 })] })), []);
  assert.deepEqual(nivel(out({ petrechos: [pet('Tarrafa', { malhaMm: 40 })] })), ['vermelho']);
  assert.deepEqual(nivel(out({ petrechos: [pet('Tarrafa', { malhaMm: 50 })] })), []);
  assert.deepEqual(nivel(out({ petrechos: [pet('Covo/armadilha', { malhaMm: 30 })] })), ['vermelho']);
  assert.deepEqual(nivel(out({ petrechos: [pet('Rede de arrasto')] })), ['vermelho']);
  assert.deepEqual(nivel(out({ petrechos: [pet('Espinhel')] })), ['amarelo']);
  assert.deepEqual(nivel(out({ petrechos: [pet('Linha e anzol')] })), []);
});

test('R28 não vale onde há norma própria', () => {
  for (const area of ['tramandai', 'patos', 'peixe', 'mampituba', 'mar'])
    assert.ok(!tem(ab({ area, petrechos: [pet('Rede de emalhe', { malhaMm: 50 })] }), 'R28'), area);
});

const uru = x => ab({ area: 'uruguai', localTipo: 'Lagoa ou rio', ...x });
const outras = x => ab({ area: 'outras', localTipo: 'Lagoa ou rio', ...x });
const niveis = (a, r) => checar(a, cfg).filter(m => m.regra === r).map(m => m.nivel);

test('R28 (IN 43) vale também na bacia do Uruguai', () => {
  assert.deepEqual(niveis(uru({ data: '2026-07-10T10:00', petrechos: [pet('Rede de emalhe', { malhaMm: 60 })] }), 'R28'), ['vermelho']);
});

test('R29: piracema do Uruguai de 1º/10 a 31/01, só linha, até 5 kg, sem motor', () => {
  const out = '2026-10-10T08:00';
  assert.ok(tem(uru({ data: out, petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R29'));
  assert.ok(!tem(uru({ data: out, petrechos: [pet('Linha e anzol')] }), 'R29'));
  assert.ok(tem(uru({ data: out, petrechos: [pet('Linha e anzol')], pescado: [{ especie: 'Traíra', kg: 6 }] }), 'R29'));
  assert.ok(tem(uru({ data: out, embarcacao: 'Motorizada', petrechos: [pet('Linha e anzol')] }), 'R29'));
  assert.ok(!tem(uru({ data: '2026-09-30T08:00', petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R29'));
  assert.ok(!tem(uru({ data: out, petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R16'), 'IN 197 não vale no Uruguai');
});

test('R30: áreas vedadas na piracema (IN 193, arts. 3º e 4º; IN 197, art. 5º)', () => {
  const linha = [pet('Linha e anzol')];
  assert.ok(tem(uru({ data: '2026-10-10T08:00', localTipo: 'Lagoa marginal', petrechos: linha }), 'R30'));
  assert.ok(tem(uru({ data: '2026-10-10T08:00', localTipo: 'Até 500 m de confluência com o rio Uruguai', petrechos: linha }), 'R30'));
  assert.ok(!tem(uru({ data: '2026-03-10T08:00', localTipo: 'Lagoa marginal', petrechos: linha }), 'R30'));
  assert.ok(tem(outras({ data: '2026-11-10T08:00', localTipo: 'Entre 200 e 1.500 m de barragem, cachoeira ou corredeira', petrechos: linha }), 'R30'));
  assert.ok(!tem(outras({ data: '2026-10-10T08:00', localTipo: 'Lagoa marginal', petrechos: linha }), 'R30'), 'IN 197 começa em 1º/11');
});

test('R31: a menos de 200 m de barragem, cachoeira ou corredeira, o ano todo (IN 43, art. 2º)', () => {
  for (const f of [uru, outras]) assert.deepEqual(niveis(f({ data: '2026-07-10T08:00', localTipo: 'Até 200 m de barragem, cachoeira ou corredeira', petrechos: [pet('Linha e anzol')] }), 'R31'), ['vermelho']);
});

test('R32: lambari em reservatório de 1º/11 a 28/02 (IN 51/2004)', () => {
  const res = (data, especie) => uru({ data, localTipo: 'Reservatório de hidrelétrica ou açude público', pescado: [{ especie, kg: 1 }] });
  assert.ok(tem(res('2027-02-20T08:00', 'Lambari'), 'R32'));
  assert.ok(!tem(res('2027-03-05T08:00', 'Lambari'), 'R32'));
  assert.ok(!tem(res('2027-02-20T08:00', 'Traíra'), 'R32'));
});

test('R33: Lagoa Mirim e Mangueira, defeso de 1º/11 a 31/01 e norma a conferir', () => {
  const mir = x => ab({ area: 'mirim', localTipo: 'Lagoa Mirim', ...x });
  assert.deepEqual(niveis(mir({ data: '2026-07-10T08:00' }), 'R33'), ['amarelo']);
  assert.ok(niveis(mir({ data: '2026-12-10T08:00', petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), 'R33').includes('vermelho'));
});

test('R27: peixes de água doce ameaçados no RS', () => {
  for (const sp of ['Dourado', 'Surubim', 'Pintado', 'Suruvi', 'Piracanjuba'])
    assert.equal(checar(uru({ pescado: [{ especie: sp, kg: 1 }] }), cfg).find(m => m.regra === 'R27')?.nivel, 'vermelho', sp);
});

test('R27: bagre de água doce não pede conferência; dourado do mar não é o Salminus', () => {
  assert.equal(checar(uru({ pescado: [{ especie: 'Bagre', kg: 1 }] }), cfg).find(m => m.regra === 'R27'), undefined);
  assert.equal(checar(uru({ pescado: [{ especie: 'Pintado-amarelo (Pimelodus maculatus)', kg: 1 }] }), cfg).find(m => m.regra === 'R27'), undefined);
  assert.equal(checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', pescado: [{ especie: 'Dourado', kg: 1 }] }), cfg).find(m => m.regra === 'R27'), undefined);
});

test('defesos por regime: vigente e próximo', () => {
  const { defesosDe } = globalThis.Normas;
  const nomes = (a, d) => defesosDe(a, d).map(x => `${x.nome}:${x.estado}`);
  assert.ok(nomes('tramandai', '2026-12-20').includes('Bagre:vigente'));
  assert.ok(nomes('tramandai', '2026-11-20').includes('Bagre:proximo'));
  assert.ok(nomes('outras', '2026-11-10').includes('Piracema:vigente'));
  assert.ok(nomes('uruguai', '2026-10-10').includes('Piracema:vigente'));
  assert.ok(nomes('uruguai', '2026-09-10').includes('Piracema:proximo'));
  assert.ok(nomes('mirim', '2027-01-10').includes('Defeso de todas as espécies:vigente'));
  assert.ok(nomes('mar', '2027-01-10').includes('Anchova:vigente'));
  assert.ok(!defesosDe('outras', '2026-06-10').some(x => x.nome === 'Piracema'));
  assert.ok(defesosDe('patos', '2026-07-10').some(x => x.nome === 'Fora do calendário do estuário' && /corvina/.test(x.texto)));
});

test('R06: tarrafa embarcada de 25 mm para peixe-rei e sardinha sob a ponte, sentido oeste (IN 17, art. 25, II)', () => {
  const base = { localTipo: 'Sob a ponte Giuseppe Garibaldi, sentido oeste (art. 25, II)', embarcacao: 'A remo', petrechos: [pet('Tarrafa', { malhaMm: 30 })] };
  assert.ok(!tem(ab({ ...base, pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), 'R06'));
  assert.ok(tem(ab({ ...base, pescado: [{ especie: 'Tainha', kg: 2 }] }), 'R06'), 'outra espécie: vale 60 mm');
  assert.ok(tem(ab({ ...base, embarcacao: 'Nenhuma', pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), 'R06'), 'desembarcado: vale 60 mm');
  assert.ok(tem(ab({ ...base, petrechos: [pet('Tarrafa', { malhaMm: 20 })], pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), 'R06'));
});

test('R34: GPS dentro das áreas da IN 17 pede conferência', () => {
  const g = (lat, lon) => ab({ gps: { lat, lon, prec: 10 } });
  const r34 = a => checar(a, cfg).filter(m => m.regra === 'R34').map(m => m.norma);
  // art. 7º, III (Lagoa dos Quadros): dentro do triângulo
  assert.match(r34(g(-29.6435, -50.0960)).join(), /art\. 7º, III/);
  // art. 5º: sobre o eixo do canal entre o pontal do Capão Grande e a antiga rodoviária
  assert.match(r34(g(-29.98636, -50.14998)).join(), /art\. 5º/);
  // longe de tudo (meio da Lagoa Itapeva)
  assert.deepEqual(r34(g(-29.50, -49.90)), []);
  // fora da bacia do Tramandaí, não avalia
  assert.deepEqual(checar({ ...g(-29.6435, -50.0960), area: 'outras' }, cfg).filter(m => m.regra === 'R34'), []);
});

test('R17 cita a Portaria SAP/MAPA 616/2022; estuário da Lagoa dos Patos usa 10 kg', () => {
  const r = checar(ab({ area: 'patos', data: '2026-10-25', categoria: 'Amador', petrechos: [pet('Linha e anzol')], pescado: [{ especie: 'Tainha', kg: 11 }] }), cfg);
  assert.ok(r.find(m => m.regra === 'R17').norma.includes('616/2022'));
});

test('R35: amador só com os petrechos da Portaria SAP/MAPA 616/2022 (fora de Tramandaí e Patos, que já têm regra própria)', () => {
  const a = (area, tipo) => ab({ area, data: '2026-06-10', categoria: 'Amador', petrechos: [pet(tipo, { malhaMm: 80 })], pescado: [] });
  const r = (area, tipo) => checar(a(area, tipo), cfg);
  for (const tipo of ['Rede de emalhe', 'Tarrafa', 'Espinhel', 'Covo/armadilha'])
    assert.ok(r('outras', tipo).some(m => m.regra === 'R35' && m.nivel === 'vermelho' && m.norma.includes('616/2022, art. 4º')), tipo);
  assert.ok(!tem(a('outras', 'Linha e anzol'), 'R35'));
  assert.ok(r('mar', 'Outro').some(m => m.regra === 'R35' && m.nivel === 'amarelo'));
  assert.ok(!tem(a('tramandai', 'Rede de emalhe'), 'R35'));
  assert.ok(!tem(ab({ area: 'outras', data: '2026-06-10', categoria: 'Profissional', petrechos: [pet('Rede de emalhe', { malhaMm: 80 })] }), 'R35'));
});

test('R27: peixe-rei sem espécie nas lagoas do peixe-rei-bicudo fica amarelo', () => {
  const r = local => checar(ab({ localPescaId: local, data: '2026-06-10', pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), cfg);
  assert.ok(!r('peixoto').some(m => /bicudo/.test(m.texto)));
  for (const l of ['emboaba', 'caconde', 'bicudo', 'lessa']) assert.ok(r(l).some(m => m.regra === 'R27' && m.nivel === 'amarelo' && /bicudo/.test(m.texto)), l);
  assert.ok(!r('tramandai').some(m => /bicudo/.test(m.texto)));
  // espécie já informada como bicudo: vermelho, sem o amarelo
  const v = checar(ab({ localPescaId: 'bicudo', data: '2026-06-10', pescado: [{ especie: 'Peixe-rei (Odontesthes bicudo)', kg: 2 }] }), cfg);
  assert.ok(v.some(m => m.regra === 'R27' && m.nivel === 'vermelho') && !v.some(m => m.nivel === 'amarelo' && m.regra === 'R27'));
});

test('mar, distância da costa: emalhe motorizado até 1 milha, 5 milhas do Albardão ao Chuí, barco a remo até 1.000 m de rede', () => {
  const mar = (localTipo, embarcacao, petrechos) => checar(ab({ area: 'mar', localTipo, embarcacao, data: '2026-06-10', petrechos }), cfg);
  const em = (m = 100, qtd = 1, comprimentoM = 300) => pet('Rede de emalhe', { malhaMm: m, qtd, comprimentoM, rgpTralha: 'Sim', alturaM: 3 });
  assert.ok(mar('Embarcado até 1 milha da costa', 'Motorizada', [em()]).some(m => m.regra === 'R13' && m.norma.includes('art. 6º')));
  assert.ok(mar('Embarcado até 5 milhas, do farol do Albardão ao Chuí', 'Motorizada', [em()]).some(m => m.regra === 'R13' && m.norma.includes('art. 7º')));
  assert.ok(!mar('Embarcado além de 1 milha', 'Motorizada', [em()]).some(m => m.regra === 'R13'));
  // barco a remo até 1 milha: permitido até 1.000 m de rede no total (art. 6º, § 1º)
  assert.ok(!mar('Embarcado até 1 milha da costa', 'A remo', [em(100, 3, 300)]).some(m => m.regra === 'R13'));
  assert.ok(mar('Embarcado até 1 milha da costa', 'A remo', [em(100, 4, 300)]).some(m => m.regra === 'R13' && /1\.200 m/.test(m.texto) && m.norma.includes('§ 1º')));
});

test('mar: arrasto motorizado cita a Lei RS 15.223/2018, art. 30, VI, e; rede sem RGP cita art. 3º, III', () => {
  const r = checar(ab({ area: 'mar', localTipo: 'Embarcado além de 1 milha', embarcacao: 'Motorizada', data: '2026-06-10',
    petrechos: [pet('Rede de arrasto'), pet('Rede de emalhe', { malhaMm: 100, rgpTralha: 'Não' })] }), cfg);
  assert.ok(r.find(m => m.regra === 'R14').norma.includes('art. 30, VI, e'));
  assert.ok(r.find(m => m.regra === 'R12').norma.includes('art. 3º, II e III'));
});

test('Tramandaí, bagre: autorizado na lista municipal fica ok fora do defeso; sem autorização, bagre sem espécie avisa', () => {
  const bagre = (especie, data, autorizadoBagre) => checar(ab({ data, pescado: [{ especie, kg: 5 }] }), { ...cfg, autorizadoBagre });
  const ok = bagre('Bagre-branco (Genidens barbus)', '2026-11-10', true);
  assert.ok(ok.some(m => m.regra === 'R27' && m.nivel === 'ok' && /15\/12/.test(m.texto)));
  // Antes de 27/10/2026 (fora da safra do automonitoramento), a lista não autoriza: bagre-branco volta a ser ameaçado proibido.
  assert.ok(bagre('Bagre-branco (Genidens barbus)', '2026-06-10', true).some(m => m.regra === 'R27' && m.nivel === 'vermelho'));
  assert.ok(!bagre('Bagre-branco (Genidens barbus)', '2026-06-10', true).some(m => m.nivel === 'ok'));
  assert.ok(!ok.some(m => m.nivel === 'vermelho'));
  assert.ok(bagre('Bagre-branco (Genidens barbus)', '2026-12-20', true).some(m => m.regra === 'R09' && m.nivel === 'vermelho')); // defeso vale para todos
  assert.ok(bagre('Bagre (Genidens planifrons)', '2026-11-10', true).some(m => m.regra === 'R27' && m.nivel === 'vermelho')); // planifrons segue proibido
  assert.ok(bagre('Bagre-branco (Genidens barbus)', '2026-11-10', false).some(m => m.regra === 'R27' && m.nivel === 'vermelho'));
  assert.ok(bagre('Bagre (espécie não identificada)', '2026-11-10', false).some(m => m.regra === 'R27' && m.nivel === 'amarelo' && /lista municipal/.test(m.texto)));
});

test('R37: embarcação sem identificação é amarelo, em qualquer área, sem multa do Dec. 6.514', () => {
  const r = checar(ab({ embarcacao: 'Motorizada', embSemId: true }), cfg).filter(m => m.regra === 'R37');
  assert.equal(r.length, 1);
  assert.equal(r[0].nivel, 'amarelo');
  assert.equal(r[0].artigo, null);
  assert.ok(r[0].norma.includes('11.959/2009, art. 24'));
  assert.ok(tem(ab({ area: 'mar', embarcacao: 'A remo', embSemId: true }), 'R37'));
  assert.ok(!tem(ab({ embarcacao: 'Nenhuma', embSemId: true }), 'R37'));
  assert.ok(!tem(ab({ embarcacao: 'Motorizada' }), 'R37'));
});

test('Área de exclusão da Barra de Tramandaí (IN 17, art. 2º): mapa de referência', () => {
  const g = (lat, lon, extra = {}, prec = 10) => ab({ gps: { lat, lon, prec }, petrechos: [pet('Rede de emalhe', { malhaMm: 100 })], ...extra });
  const art2 = a => checar(a, cfg).filter(m => /art\. 2º/.test(m.norma));
  // canal (bacia) e mar (3 km mar adentro): vermelho, crime
  for (const [la, lo, area] of [[-29.9812, -50.1300, 'tramandai'], [-29.985, -50.100, 'mar']]) {
    const r = art2(g(la, lo, { area, localTipo: '' }));
    assert.equal(r.length, 1); assert.equal(r[0].regra, 'R10'); assert.equal(r[0].nivel, 'vermelho'); assert.match(r[0].enquadramento, /Lei 9\.605/);
  }
  // fora: praia ao norte, mar ao sul, Lagoa Tramandaí
  for (const [la, lo] of [[-29.950, -50.105], [-30.02, -50.09], [-29.97, -50.16]]) assert.deepEqual(art2(g(la, lo, { area: 'mar' })), []);
  // perto do limite, dentro da precisão do GPS: amarelo para conferir
  const borda = art2(g(-29.9805, -50.1345, {}, 30));
  assert.equal(borda.length, 1); assert.equal(borda[0].regra, 'R34'); assert.equal(borda[0].nivel, 'amarelo');
  // sobre ou sob a ponte: vale a regra própria (arts. 3º e 25), não o art. 2º pelo GPS
  assert.deepEqual(art2(g(-29.9812, -50.1300, { localTipo: 'Sobre a ponte Giuseppe Garibaldi (art. 3º)', petrechos: [pet('Linha e anzol')] })), []);
  // sem petrecho registrado, não indica
  assert.deepEqual(art2(g(-29.9812, -50.1300, { petrechos: [] })), []);
  // linha e anzol (linha de mão, caniço, molinete) é permitido na área; outro petrecho junto, não
  assert.deepEqual(art2(g(-29.9812, -50.1300, { petrechos: [pet('Linha e anzol')] })), []);
  assert.deepEqual(art2(g(-29.985, -50.100, { area: 'mar', petrechos: [pet('Linha e anzol')] }, 30)), []);
  assert.equal(art2(g(-29.9812, -50.1300, { petrechos: [pet('Linha e anzol'), pet('Rede de emalhe', { malhaMm: 100 })] }))[0].nivel, 'vermelho');
  // sem GPS, no mar: ponto escolhido à mão
  const m = a => checar(ab({ area: 'mar', localTipo: 'Área da Barra de Tramandaí (IN 17, art. 2º)', petrechos: [pet(a)] }), cfg);
  assert.ok(m('Rede de emalhe').some(x => x.regra === 'R10' && x.nivel === 'vermelho'));
  assert.ok(!m('Linha e anzol').some(x => x.regra === 'R10'));
  assert.ok(LOCAIS.mar.includes('Área da Barra de Tramandaí (IN 17, art. 2º)'));
});

test('R39: a partir de 27/10/2026, na safra, na Bacia do Tramandaí, bagre só para quem está no automonitoramento', () => {
  const bagre = (especie, data, autorizadoBagre, area = 'tramandai') => checar(ab({ area, data, pescado: [{ especie, kg: 5 }] }), { ...cfg, autorizadoBagre });
  const r39 = (...a) => bagre(...a).filter(m => m.regra === 'R39');
  for (const d of ['2026-10-27T06:00', '2026-11-01T06:00', '2026-11-20T10:00', '2026-12-14T23:00']) {
    const r = r39('Bagre (Genidens genidens)', d, false);
    assert.equal(r.length, 1, d); assert.equal(r[0].nivel, 'vermelho'); assert.match(r[0].texto, /automonitoramento/);
  }
  assert.equal(r39('Bagre', '2026-11-10T10:00', false).length, 1); // sem espécie também
  assert.deepEqual(r39('Bagre (Genidens genidens)', '2026-11-10T10:00', true), []); // na lista
  assert.deepEqual(r39('Bagre (Genidens genidens)', '2026-10-26T10:00', false), []); // antes de 27/10
  assert.deepEqual(r39('Bagre (Genidens genidens)', '2026-12-20T10:00', false), []); // defeso: R09
  assert.deepEqual(r39('Bagre (Genidens genidens)', '2026-11-10T10:00', false, 'mar'), []); // fora da bacia
  assert.ok(bagre('Bagre (Genidens genidens)', '2026-12-20T10:00', false).some(m => m.regra === 'R09'));
});

test('R40: Lagoa do Peixe pelo Termo de Compromisso 02/2019 (ICMBio e Colônia Z11)', () => {
  const pk = extra => checar(ab({ area: 'peixe', localTipo: 'Lagoa do Peixe', ...extra }), cfg).filter(m => m.regra === 'R40');
  const nv = extra => pk(extra).map(m => m.nivel);
  assert.ok(LOCAIS.peixe.includes('Canal da barra da Lagoa do Peixe'));
  assert.deepEqual(nv({ embarcacao: 'Motorizada', petrechos: [pet('Tarrafa', { malhaMm: 70 })] }), ['vermelho']);
  assert.deepEqual(nv({ petrechos: [pet('Rede de arrasto')] }), ['vermelho']);
  assert.deepEqual(nv({ localTipo: 'Lagamar, valo ou canal proibido (Veiana, Pai João, Ruivo)', petrechos: [pet('Tarrafa', { malhaMm: 70 })] }), ['vermelho']);
  assert.deepEqual(nv({ localTipo: 'Canal da barra da Lagoa do Peixe', petrechos: [pet('Tarrafa', { malhaMm: 70 })], pescado: [{ especie: 'Tainha', kg: 3 }] }), []);
  assert.deepEqual(nv({ localTipo: 'Canal da barra da Lagoa do Peixe', petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), ['vermelho']);
  assert.deepEqual(nv({ localTipo: 'Praia ao sul da barra (trecho de 8 km vedado)', petrechos: [pet('Linha e anzol')] }), ['vermelho']);
  assert.deepEqual(nv({ petrechos: [pet('Tarrafa', { malhaMm: 50 })] }), ['vermelho']);
  assert.deepEqual(nv({ petrechos: [pet('Aviãozinho', { malhaMm: 20 })] }), ['vermelho']);
  assert.deepEqual(nv({ petrechos: [pet('Rede de emalhe', { malhaMm: 30 })] }), ['vermelho']);
  assert.deepEqual(nv({ petrechos: [pet('Rede de emalhe', { malhaMm: 50 })], pescado: [{ especie: 'Peixe-rei', kg: 2 }] }), []);
  assert.deepEqual(nv({ petrechos: [pet('Rede de emalhe', { malhaMm: 50 })], pescado: [{ especie: 'Tainha', kg: 2 }] }), ['amarelo']);
  assert.ok(pk({ embarcacao: 'Motorizada' })[0].norma.includes('02/2019'));
});

test('R41: GPS no Parque Nacional da Lagoa do Peixe (Decreto 93.546/1986) e no trecho vedado ao sul da barra', () => {
  const g = (lat, lon, extra = {}, prec = 10) => checar(ab({ area: 'mar', localTipo: '', gps: { lat, lon, prec }, petrechos: [pet('Linha e anzol')], ...extra }), cfg).filter(m => m.regra === 'R41');
  // dentro do Parque, profissional: conferir a carteira do ICMBio; amador ou sem RGP: vermelho
  assert.deepEqual(g(-31.25, -50.95).map(m => m.nivel), ['amarelo']);
  for (const categoria of ['Amador', 'Sem RGP ou licença']) {
    const r = g(-31.25, -50.95, { categoria });
    assert.deepEqual(r.map(m => m.nivel), ['vermelho'], categoria); assert.match(r[0].norma, /93\.546/);
  }
  // trecho vedado ao sul da barra: vermelho para todos
  const v = g(-31.4261, -51.1047);
  assert.deepEqual(v.map(m => m.nivel), ['vermelho']); assert.match(v[0].norma, /cl\. 9ª, III/);
  // fora: Lagoa dos Patos e mar longe
  assert.deepEqual(g(-31.20, -51.05, { area: 'patos' }), []);
  assert.deepEqual(g(-31.30, -50.90), []);
  // perto do limite, dentro da precisão: conferir
  assert.deepEqual(g(-31.25, -50.95, {}, 5000).map(m => m.nivel), ['amarelo']);
  assert.match(g(-31.25, -50.95, { categoria: 'Amador' }, 5000)[0].texto, /limite/);
  // sem petrecho, não indica
  assert.deepEqual(g(-31.25, -50.95, { petrechos: [] }), []);
});

test('Barra de Tramandaí e Imbé: limites no mar contados dos molhes (3 km do molhe sul, 2 km do molhe norte)', () => {
  const r = (lat, lon) => checar(ab({ area: 'mar', localTipo: '', gps: { lat, lon, prec: 10 }, petrechos: [pet('Rede de emalhe', { malhaMm: 100 })] }), cfg)
    .filter(m => /art\. 2º/.test(m.norma)).map(m => m.regra);
  assert.deepEqual(r(-30.00661, -50.12128), ['R10']); // 2.900 m ao sul do molhe sul, 1 km mar adentro
  assert.deepEqual(r(-30.0087, -50.12225), []); // 3.150 m ao sul
  assert.deepEqual(r(-29.96246, -50.10144), ['R10']); // 1.900 m ao norte do molhe norte
  assert.deepEqual(r(-29.96036, -50.10051), []); // 2.150 m ao norte
});

test('R42: pesca com drone é vermelho em qualquer área (rol de petrechos taxativo; Lei 9.605, art. 34, p. ún., II)', () => {
  for (const area of ['mar', 'tramandai', 'patos', 'outras']) {
    const r = checar(ab({ area, petrechos: [pet('Linha e anzol'), pet('Drone (lançamento de linha)')] }), cfg).filter(m => m.regra === 'R42');
    assert.equal(r.length, 1, area); assert.equal(r[0].nivel, 'vermelho');
    assert.match(r[0].enquadramento, /art\. 34, p\. ún\., II/); assert.equal(r[0].artigo, 35);
  }
  assert.ok(!checar(ab({ petrechos: [pet('Linha e anzol')] }), cfg).some(m => m.regra === 'R42'));
});

test('Rede de espera: é rede de emalhe fixa e segue as mesmas regras', () => {
  const regras = tipo => checar(ab({ area: 'mar', localTipo: 'Embarcado até 1 milha da costa', embarcacao: 'Motorizada', petrechos: [pet(tipo, { malhaMm: 50 })] }), cfg)
    .map(m => [m.regra, m.nivel]).sort().join();
  assert.equal(regras('Rede de espera'), regras('Rede de emalhe'));
  assert.ok(regras('Rede de espera').includes('R13'));
  assert.equal(globalThis.Orla.checar({ area: 'mar', praia: 'Tramandaí', zonaOrla: 'surfe', data: '2026-05-10T10:00', categoria: 'Profissional', localTipo: 'Praia (desembarcado)', petrechos: [pet('Rede de espera')] })[0].nivel, 'vermelho');
});

test('IN 17, art. 2º, p. ún. (INI MPA/MMA 7/2013): exceções na área da Barra de Tramandaí e Imbé', () => {
  const canal = (petrechos, extra = {}) => checar(ab({ area: 'tramandai', localTipo: 'Canal da Barra e Boca da Barra (IN 17, art. 2º)', embarcacao: 'Nenhuma', petrechos, ...extra }), cfg)
    .filter(m => /art\. 2º/.test(m.norma) && m.regra === 'R10' && m.nivel === 'vermelho');
  // I: tarrafa desembarcada de 60 mm
  assert.deepEqual(canal([pet('Tarrafa', { malhaMm: 60 })]), []);
  assert.equal(canal([pet('Tarrafa', { malhaMm: 50 })]).length, 1);
  assert.equal(canal([pet('Tarrafa', { malhaMm: 70 })], { embarcacao: 'A remo' }).length, 1);
  // III: linha desembarcada, um petrecho por pescador
  assert.deepEqual(canal([pet('Linha e anzol')]), []);
  assert.equal(canal([pet('Linha e anzol', { qtd: 2 })]).length, 1);
  assert.equal(canal([pet('Linha e anzol')], { embarcacao: 'A remo' }).length, 1);
  // IV: coca (puçá) do profissional, desembarcada: permitida, com aviso do ponto
  assert.deepEqual(canal([pet('Puçá (coca)')]), []);
  assert.equal(canal([pet('Puçá (coca)')], { categoria: 'Amador' }).length, 1);
  const coca = checar(ab({ area: 'tramandai', localTipo: 'Canal da Barra e Boca da Barra (IN 17, art. 2º)', petrechos: [pet('Puçá (coca)')] }), cfg);
  assert.ok(coca.some(m => m.nivel === 'amarelo' && /Bico da Pedra/.test(m.texto)));
  // rede continua proibida
  assert.equal(canal([pet('Rede de emalhe', { malhaMm: 100 })]).length, 1);
  assert.match(canal([pet('Rede de emalhe', { malhaMm: 100 })])[0].norma, /7\/2013/);
  // mar, pelo GPS: linha embarcada não é exceção; tarrafa de 60 mm desembarcada é
  const mar = (petrechos, extra = {}) => checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', embarcacao: 'Nenhuma', gps: { lat: -29.985, lon: -50.100, prec: 10 }, petrechos, ...extra }), cfg)
    .filter(m => /art\. 2º/.test(m.norma));
  assert.deepEqual(mar([pet('Tarrafa', { malhaMm: 60 })]), []);
  assert.equal(mar([pet('Linha e anzol')], { localTipo: 'Embarcado até 1 milha da costa', embarcacao: 'A remo' }).length, 1);
});

test('IN 17, art. 21 (INI 7/2013): petrecho sem o RGP do pescador', () => {
  const r = (petrechos, area = 'tramandai') => checar(ab({ area, localTipo: 'Lagoa Tramandaí', petrechos }), cfg).filter(m => m.regra === 'R43');
  assert.deepEqual(r([pet('Tarrafa', { malhaMm: 60, rgpTralha: 'Não' })]).map(m => m.nivel), ['vermelho']);
  assert.deepEqual(r([pet('Tarrafa', { malhaMm: 60, rgpTralha: 'Sim' })]), []);
  assert.deepEqual(r([pet('Linha e anzol', { rgpTralha: 'Não' })]), []);
  assert.deepEqual(r([pet('Rede de espera', { malhaMm: 80, rgpTralha: 'Sim' })]), []);
  assert.deepEqual(r([pet('Tarrafa', { malhaMm: 60, rgpTralha: 'Não' })], 'patos'), []);
});

test('R16 na Bacia do Tramandaí: piracema vale nas lagoas de cima (IN 197/2008, art. 3º, V só exclui Tramandaí, Armazém, Custódia e Manoel Vicente)', () => {
  const nov = '2026-11-24T10:00';
  const r16 = a => checar(ab({ data: nov, petrechos: [pet('Rede de emalhe', { malhaMm: 90, rgpTralha: 'Sim' })], ...a }), cfg).filter(m => m.regra === 'R16');
  for (const id of ['itapeva', 'quadros', 'pinguela', 'malvas', 'palmital', 'passo', 'cornelio', 'rioscardoso', 'cerquinha', 'emboaba']) {
    const m = r16({ localPescaId: id });
    assert.ok(m.some(x => x.nivel === 'vermelho' && x.norma.includes('197/2008, art. 4º')), id);
  }
  for (const id of ['tramandai', 'armazem', 'custodias', 'manoelvicente']) assert.equal(r16({ localPescaId: id }).length, 0, id);
  // O ponto escolhido manda: Lagoa Tramandaí ou Armazém fora; canal, ponte e Braço Morto: conferir.
  assert.equal(r16({ localPescaId: 'itapeva', localTipo: 'Lagoa Tramandaí' }).length, 0);
  assert.ok(r16({ localPescaId: 'barratramandai', localTipo: 'Canal da Barra e Boca da Barra (IN 17, art. 2º)' }).every(x => x.nivel === 'amarelo'));
  assert.ok(r16({ localPescaId: 'bracomorto' }).some(x => x.nivel === 'amarelo'));
  // Escolhido pelo município: não se sabe a lagoa.
  assert.ok(r16({ localPescaId: 'm:Osório:L010' }).every(x => x.nivel === 'amarelo'));
  assert.ok(r16({ localPescaId: '', localTipo: 'Faixa de 150 m das margens: Itapeva, Quadros, Pinguela, Malva, Palmital, Passo (art. 6º)' }).some(x => x.nivel === 'vermelho'));
  // Linha e anzol até 5 kg passa; mais de 5 kg não; fora do período nada.
  assert.equal(r16({ localPescaId: 'itapeva', petrechos: [pet('Linha e anzol')], pescado: [{ especie: 'Traíra', kg: 4 }] }).length, 0);
  assert.ok(r16({ localPescaId: 'itapeva', petrechos: [pet('Linha e anzol')], pescado: [{ especie: 'Traíra', kg: 6 }] }).some(x => x.nivel === 'vermelho'));
  assert.equal(r16({ localPescaId: 'itapeva', data: '2026-10-31T10:00' }).length, 0);
  assert.ok(r16({ localPescaId: 'itapeva', data: '2027-01-31T10:00' }).length);
});

test('Defesos e resumo da Bacia do Tramandaí trazem a piracema', () => {
  const { defesosDe, RESUMO } = globalThis.Normas;
  assert.ok(defesosDe('tramandai', '2026-11-24').some(d => d.nome.startsWith('Piracema') && d.estado === 'vigente'));
  assert.ok(RESUMO.tramandai.some(t => t.includes('Piracema') && t.includes('Custódia')));
});

test('R44: aviãozinho no mar é vermelho (rol de petrechos taxativo)', () => {
  const mar = a => checar(ab({ area: 'mar', localTipo: 'Embarcado até 1 milha da costa', embarcacao: 'A remo', ...a }), cfg).filter(m => m.regra === 'R44');
  const m = mar({ petrechos: [pet('Aviãozinho', { malhaMm: 25 })] });
  assert.ok(m.some(x => x.nivel === 'vermelho' && x.enquadramento.includes('34, p. ún., II')));
  assert.equal(mar({ localTipo: 'Praia (desembarcado)', embarcacao: 'Nenhuma', petrechos: [pet('Aviãozinho')] }).length, 1);
  assert.equal(mar({ petrechos: [pet('Tarrafa')] }).length, 0);
  assert.ok(!tem(ab({ localTipo: 'Laguna do Armazém', petrechos: [pet('Aviãozinho', { malhaMm: 25 })] }), 'R44'));
});

test('Lei 15.587/2026: captura de ameaçada segue no art. 34 (art. 29, § 6º exclui a pesca); guarda, transporte ou venda, art. 29-A, § 2º, I', () => {
  const r = checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', pescado: [{ especie: 'Miraguaia (Pogonias courbina)', kg: 3 }] }), cfg).find(m => m.regra === 'R27');
  assert.equal(r.nivel, 'vermelho');
  assert.match(r.enquadramento, /art\. 34, p\. ún\., I/);
  assert.doesNotMatch(r.enquadramento, /29, § 4º/); // o art. 29 não se aplica aos atos de pesca
  assert.match(r.enquadramento, /art\. 29, § 6º/);
  assert.match(r.enquadramento, /art\. 29-A, § 2º, I/);
  assert.match(r.enquadramento, /juiz/); // pena máxima acima de 4 anos: fiança só judicial (CPP, art. 322)
  assert.match(r.norma, /1\.667\/2026/);
  assert.doesNotMatch(r.norma, /445\/2014/); // revogada pela Portaria GM/MMA 1.667/2026
});

test('Bagre na Bacia do Tramandaí: safra 2027 de 01/04 a 14/12, só automonitoramento (processo 5070910-33.2015.4.04.7100)', () => {
  const bagre = (especie, data, autorizadoBagre) => checar(ab({ data, pescado: [{ especie, kg: 5 }] }), { ...cfg, autorizadoBagre });
  const r39 = bagre('Bagre (Genidens genidens)', '2027-04-10T10:00', false).filter(m => m.regra === 'R39');
  assert.equal(r39.length, 1);
  assert.match(r39[0].texto, /01\/04 a 14\/12/);
  assert.match(r39[0].norma, /5070910-33\.2015\.4\.04\.7100/);
  assert.deepEqual(bagre('Bagre (Genidens genidens)', '2027-03-31T10:00', false).filter(m => m.regra === 'R39'), []); // defeso: R09
  const ok = bagre('Bagre-branco (Genidens barbus)', '2027-05-10T10:00', true);
  assert.ok(ok.some(m => m.regra === 'R27' && m.nivel === 'ok') && !ok.some(m => m.nivel === 'vermelho'));
  assert.ok(globalThis.Normas.defesosDe('tramandai', '2027-05-10').some(d => d.nome.startsWith('Bagre') && d.estado === 'vigente'));
});

test('Crime de pesca: não cabe TC, condução à DP (só com motivo vermelho de crime)', () => {
  const { conducaoDP } = globalThis.Normas;
  assert.equal(conducaoDP([{ nivel: 'vermelho', enquadramento: 'Crime: Lei 9.605/98, art. 34 c/c art. 36 · Infração: Dec. 6.514/2008, art. 35' }]), true);
  assert.equal(conducaoDP([{ nivel: 'amarelo', enquadramento: 'Crime: Lei 9.605/98, art. 34' }]), false);
  assert.equal(conducaoDP([{ nivel: 'vermelho', enquadramento: '' }, { nivel: 'vermelho' }]), false); // só infração ou norma municipal
});

test('R09 no mar: bagre de 15/12 a 31/03, mesmo período da bacia', () => {
  const mar = data => checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', data, pescado: [{ especie: 'Bagre (Genidens genidens)', kg: 2 }] }), cfg);
  for (const d of ['2026-12-15T06:00', '2026-12-31T10:00', '2027-01-15T10:00', '2027-03-31T23:00']) {
    const r = mar(d).filter(m => m.regra === 'R09');
    assert.equal(r.length, 1, d); assert.equal(r[0].nivel, 'vermelho'); assert.match(r[0].norma, /SUDEPE 42\/1984/);
  }
  for (const d of ['2026-12-14T23:00', '2027-04-01T06:00']) assert.ok(!mar(d).some(m => m.regra === 'R09'), d);
  assert.ok(!checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', data: '2027-01-15T10:00', pescado: [{ especie: 'Tainha', kg: 2 }] }), cfg).some(m => m.regra === 'R09'));
});

test('Defesos do mar: bagre aparece na faixa de 15/12 a 31/03', () => {
  const nomes = data => globalThis.Normas.defesosDe('mar', data).map(d => d.nome);
  assert.ok(nomes('2026-12-26').includes('Bagre'));
  assert.ok(!nomes('2027-06-10').includes('Bagre'));
});

test('Amador: base legal é a Portaria SAP/MAPA 616/2022 (a INI MPA/MMA 09/2012 foi revogada pelo art. 19)', () => {
  const r = checar(ab({ area: 'mar', localTipo: 'Praia (desembarcado)', petrechos: [pet('Drone (lançamento de linha)')] }), cfg).find(m => m.regra === 'R42');
  assert.ok(r.norma.includes('616/2022, art. 4º'));
  assert.ok(!r.norma.includes('09/2012'));
});

test('R42: cita a Lei RS 15.223/2018 (amador: art. 6º, § 4º; qualquer pescador: art. 30, VI, c)', () => {
  const r = checar(ab({ area: 'mar', petrechos: [pet('Drone (lançamento de linha)')] }), cfg).find(m => m.regra === 'R42');
  assert.match(r.norma, /Lei RS 15\.223\/2018, art\. 30, VI, c/);
  assert.match(r.norma, /Amador: Lei RS 15\.223\/2018, art\. 6º, § 4º/);
});

test('R35: cita a Lei RS 15.223/2018, art. 6º, § 4º, menos no puçá, que a lei estadual permite', () => {
  const r = tipo => checar(ab({ area: 'mar', data: '2026-06-10', categoria: 'Amador', petrechos: [pet(tipo, { malhaMm: 80 })], pescado: [] }), cfg).find(m => m.regra === 'R35' && m.nivel === 'vermelho');
  assert.match(r('Tarrafa').norma, /15\.223\/2018, art\. 6º, § 4º/);
  assert.ok(!r('Puçá (coca)').norma.includes('15.223'));
});
