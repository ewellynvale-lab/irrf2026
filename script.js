const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function fillTables() {
    const inssBody = document.querySelector('#tbl-inss tbody');
    inssBody.innerHTML = CONSTANTS.inss_brackets.map(b => `<tr><td>${fmtBRL.format(b.de)}</td><td>${b.ate > 90000 ? 'Teto' : fmtBRL.format(b.ate)}</td><td>${(b.aliquota * 100).toFixed(1)}%</td><td>${fmtBRL.format(b.deducao || 0)}</td></tr>`).join('');

    const ir2025Body = document.querySelector('#tbl-ir2025 tbody');
    ir2025Body.innerHTML = CONSTANTS.ir2025_brackets.map(b => `<tr><td>${fmtBRL.format(b.de)}</td><td>${b.ate > 90000 ? 'Acima' : fmtBRL.format(b.ate)}</td><td>${b.aliquota}%</td><td>${fmtBRL.format(b.deducao)}</td></tr>`).join('');

    const ir2026Body = document.querySelector('#tbl-ir2026 tbody');
    ir2026Body.innerHTML = CONSTANTS.ir2026.faixas.map(f => `
        <tr>
            <td>${fmtBRL.format(f.de)}</td>
            <td>${f.ate > 999999 ? '999.999,99' : fmtBRL.format(f.ate)}</td>
            <td>${fmtBRL.format(f.redutor)}</td>
            <td>${f.mostrarIndice ? CONSTANTS.ir2026.indice : ''}</td>
        </tr>
    `).join('');
}

function run() {
    const base = parseFloat(document.getElementById('base').value) || 0;
    const qtdDep = parseInt(document.getElementById('qtdDep').value) || 0;
    const dedDep = parseFloat(document.getElementById('deducaoDep').value) || 189.59;
    const tetoINSS = parseFloat(document.getElementById('inssTeto').value) || 988.07;
    const abono = parseFloat(document.getElementById('tercoAbono').value) || 0;
    const inssAuto = document.getElementById('inssAuto').checked;
    const inssManualVal = parseFloat(document.getElementById('inssManualValue').value) || 0;

    const inss = inssAuto ? calcINSS(base, tetoINSS) : inssManualVal;
    const depTotal = qtdDep * dedDep;
    const baseBrutaAbono = base + abono;

    const cenarioSimp = baseBrutaAbono - 607.20;
    const cenarioLegais = baseBrutaAbono - depTotal - inss;
    const base2025 = Math.max(0, cenarioSimp < cenarioLegais ? cenarioSimp : cenarioLegais);
    const ir2025 = calcIR2025(base2025);

    const somaDeducoes = base2025 + depTotal + inss;
    const comparativoAbono = base + abono;
    let baseDed = (somaDeducoes < comparativoAbono) ? comparativoAbono : somaDeducoes;

    let b9 = 0;
    if (base <= 5000) b9 = 312.89;
    else if (base <= 7350) b9 = 978.62 - (0.133145 * baseDed);

    let b10 = (base <= 5000) ? 0 : (base <= 7350 ? Math.max(0, ir2025 - b9) : ir2025);

    document.getElementById('out-inss').textContent = fmtBRL.format(inss);
    document.getElementById('out-base2025').textContent = fmtBRL.format(base2025);
    document.getElementById('out-baseDed').textContent = fmtBRL.format(baseDed);
    document.getElementById('out-ir2026').textContent = fmtBRL.format(b10);

    // MEMÓRIA DE CÁLCULO DETALHADA
    document.getElementById('mem-rows').innerHTML = `
        <tr><td><b>Base Bruta</b></td><td>Salário (${fmtBRL.format(base)}) + 1/3 Abono (${fmtBRL.format(abono)})</td><td>${fmtBRL.format(baseBrutaAbono)}</td></tr>
        <tr><td><b>Dedução IR 2025</b></td><td>Maior valor entre Simplificado (R$ 607,20) e Legais (${fmtBRL.format(inss + depTotal)})</td><td>${fmtBRL.format(baseBrutaAbono - base2025)}</td></tr>
        <tr><td><b>Base IR 2025 (B6)</b></td><td>Base Bruta - Dedução Escolhida</td><td>${fmtBRL.format(base2025)}</td></tr>
        <tr><td><b>Comparativo B8</b></td><td>Soma Deduções (${fmtBRL.format(somaDeducoes)}) vs Base+Abono (${fmtBRL.format(comparativoAbono)})</td><td>Regra do SE</td></tr>
        <tr><td><b>Base p/ Dedução (B8)</b></td><td>Resultado da comparação acima</td><td><b>${fmtBRL.format(baseDed)}</b></td></tr>
        <tr><td><b>Redutor (B9)</b></td><td>Cálculo do índice sobre a Base B8</td><td>${fmtBRL.format(b9)}</td></tr>
        <tr><td><b>IR 2026 (B10)</b></td><td>IR 2025 (${fmtBRL.format(ir2025)}) - Redutor B9 (${fmtBRL.format(b9)})</td><td><b>${fmtBRL.format(b10)}</b></td></tr>
    `;
}

function limpar() {
    // Limpa inputs
    document.getElementById('base').value = "";
    document.getElementById('qtdDep').value = "0";
    document.getElementById('tercoAbono').value = "0";
    document.getElementById('inssManualValue').value = "";
    
    // Limpa resultados
    const outputs = ['out-inss', 'out-base2025', 'out-baseDed', 'out-ir2026'];
    outputs.forEach(id => document.getElementById(id).textContent = "—");
    
    // Limpa memória
    document.getElementById('mem-rows').innerHTML = "";
}

// Funções auxiliares (calcINSS e calcIR2025 permanecem iguais)
function calcINSS(base, teto) {
    const faixas = CONSTANTS.inss_brackets;
    let restante = base, total = 0;
    for (let i = 0; i < faixas.length; i++) {
        const limFaixa = faixas[i].ate - (i > 0 ? faixas[i - 1].ate : 0);
        const baseFaixa = Math.max(0, Math.min(restante, limFaixa));
        total += baseFaixa * faixas[i].aliquota;
        restante -= baseFaixa;
    }
    return Math.min(total, teto);
}

function calcIR2025(baseIR) {
    const b = CONSTANTS.ir2025_brackets;
    const faixa = [...b].reverse().find(f => baseIR >= f.de);
    if (!faixa || faixa.aliquota === 0) return 0;
    return (baseIR * (faixa.aliquota / 100)) - faixa.deducao;
}

document.addEventListener('DOMContentLoaded', () => {
    fillTables();
    document.getElementById('btn-calc').addEventListener('click', run);
    document.getElementById('btn-reset').addEventListener('click', limpar);
    document.getElementById('inssAuto').addEventListener('change', function() {
        document.getElementById('inssManualContainer').style.display = this.checked ? 'none' : 'block';
    });
    document.getElementById('mem-toggle').addEventListener('click', () => {
        const content = document.getElementById('mem-content');
        content.style.display = content.style.display === 'none' ? 'block' : 'none';
    });
});