// Copie este arquivo, mude o nome e apague o que não usar. Tudo é opcional.
export default {
  titulo: 'Nova situação',
  duracao: 12,              // múltiplo de 6, para o loop fechar

  // --- cenário próprio. Sem esta função, usa a estrada (e aí vale letreiro: '24H') ---
  chao: null,               // realista: 'terra' usa o chão do deserto
  ceu: true,                // realista: false tira o céu de fim de tarde
  cenario({ add, box, mat, tex, noise, fundo, THREE, domo, RL }) {
    // no pintado o céu é desenhado aqui; no realista ele já vem pronto
    if (!RL) domo((g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h * .55); c.addColorStop(0, '#3E7FA0'); c.addColorStop(1, '#BFE3DC'); g.fillStyle = c; g.fillRect(0, 0, w, h); });
    const piso = tex(64, 64, (g, w, h) => { g.fillStyle = '#7d8a92'; g.fillRect(0, 0, w, h); noise(g, w, h, 20); }, [8, 8]);
    add(fundo, new THREE.PlaneGeometry(20, 20), mat({ map: piso }), [0, -.002, 0], [-Math.PI / 2, 0, 0]);
    add(fundo, box(8, 3, .1), mat({ color: '#4F93A6' }), [0, 1.5, -3]);
  },

  // --- luz: forças são multiplicadores do padrão de cada estilo ---
  luz: { sol: { forca: 1 }, ceu: { forca: 1 } },

  // --- objetos da mesa que saem de cena ---
  esconder: ['gabinete'],

  // --- som ---
  sons: { ventoinha: true, ambiente: null },   // 'chuva', 'vento' ou 'grilos'
};
