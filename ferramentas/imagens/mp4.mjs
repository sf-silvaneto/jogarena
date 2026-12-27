// Junta quadros H.264 em um MP4 sem audio, com o tempo exato de cada um. O MediaRecorder, usado antes, perdia quase um segundo no comeco do video.
const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], zeros = n => Array(n).fill(0), texto = t => [...Buffer.from(t, 'latin1')];
const caixa = (nome, ...partes) => { const b = Buffer.concat(partes.map(p => Buffer.from(p))); return Buffer.concat([Buffer.from([...u32(b.length + 8), ...texto(nome)]), b]); };
const MATRIZ = [1 << 16, 0, 0, 0, 1 << 16, 0, 0, 0, 1 << 30].flatMap(u32), POR_QUADRO = 512;

/** quadros: [{ dados: Buffer, chave: boolean }], na ordem em que aparecem; avcC: a descricao que o codificador devolve. */
export function juntarMp4(quadros, { largura, altura, ritmo, avcC }) {
  const escala = ritmo * POR_QUADRO, dura = quadros.length * POR_QUADRO, chaves = quadros.flatMap((q, i) => q.chave ? [i + 1] : []);
  const avc1 = caixa('avc1', zeros(6), u16(1), zeros(16), u16(largura), u16(altura), u32(0x480000), u32(0x480000), zeros(4), u16(1), zeros(32), u16(24), u16(65535), caixa('avcC', avcC));
  const montar = onde => caixa('moov',
    caixa('mvhd', zeros(12), u32(escala), u32(dura), u32(1 << 16), u16(256), zeros(10), MATRIZ, zeros(24), u32(2)),
    caixa('trak', caixa('tkhd', [0, 0, 0, 3], zeros(8), u32(1), zeros(4), u32(dura), zeros(16), MATRIZ, u32(largura * 65536), u32(altura * 65536)),
      caixa('mdia', caixa('mdhd', zeros(12), u32(escala), u32(dura), u16(0x55c4), zeros(2)), caixa('hdlr', zeros(8), texto('vide'), zeros(12), texto('Video\0')),
        caixa('minf', caixa('vmhd', [0, 0, 0, 1], zeros(8)), caixa('dinf', caixa('dref', zeros(4), u32(1), caixa('url ', [0, 0, 0, 1]))),
          caixa('stbl', caixa('stsd', zeros(4), u32(1), avc1), caixa('stts', zeros(4), u32(1), u32(quadros.length), u32(POR_QUADRO)), caixa('stss', zeros(4), u32(chaves.length), chaves.flatMap(u32)),
            caixa('stsc', zeros(4), u32(1), u32(1), u32(quadros.length), u32(1)), caixa('stsz', zeros(8), u32(quadros.length), quadros.flatMap(q => u32(q.dados.length))), caixa('stco', zeros(4), u32(1), u32(onde)))))));
  const tipo = caixa('ftyp', texto('isom'), u32(512), texto('isomiso2avc1mp41')), indice = montar(tipo.length + montar(0).length + 8);
  return Buffer.concat([tipo, indice, caixa('mdat', ...quadros.map(q => q.dados))]);
}
