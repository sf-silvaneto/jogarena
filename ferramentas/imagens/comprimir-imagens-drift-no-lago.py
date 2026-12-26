# Refaz as imagens do Drift no Lago em AVIF, a partir das originais em docs/originais/codigo/fuji-drift.
#   python -I ferramentas/imagens/comprimir-imagens-drift-no-lago.py <pasta de saida> [pasta com as .webp de hoje] [pedaco do nome]     (precisa do Pillow com AVIF)
# Cada imagem usa a menor qualidade que ainda fica tao fiel a original quanto a .webp que substitui, em cor e textura fina.
# O TETO vale para o que a .webp guardava sem perda, como a transparencia: 46 dB e um erro medio perto de 1 em 255.
import io, os, site, sys
from concurrent.futures import ThreadPoolExecutor
from glob import glob
sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image

TETO = (42., 46., .99)
# Nas de relevo (-surface) o quarto canal e um dado do material, igual aos outros tres, que hoje tem 22 a 32 dB.
TETO_DO_RELEVO = (42., 38., .99)
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
originais = os.path.join(raiz, 'docs/originais/codigo/fuji-drift/assets')
saida = sys.argv[1]
hoje = sys.argv[2] if len(sys.argv) > 2 else os.path.join(raiz, 'jogos/drift-no-lago/assets')


def blocos(x):
    h, w = x.shape[0] // 8 * 8, x.shape[1] // 8 * 8
    return x[:h, :w].reshape(h // 8, 8, w // 8, 8).swapaxes(1, 2).reshape(-1, 64)


def medir(a, b):
    """Erro da cor, erro da transparencia e semelhanca da textura (SSIM em blocos de 8). Maior e melhor."""
    v = a[..., 3] > 8
    psnr = lambda e: 99. if e == 0 else 10 * np.log10(65025 / e)
    cor = psnr(np.mean((a[..., :3][v] - b[..., :3][v]) ** 2)) if v.any() else 99.
    alfa = psnr(np.mean((a[..., 3] - b[..., 3]) ** 2))
    x, y = (blocos(i[..., :3].mean(-1)) for i in (a, b))
    vale = blocos(v.astype(np.float32)).mean(1) > .9
    if not vale.any(): return cor, alfa, 1.
    x, y = x[vale], y[vale]
    mx, my = x.mean(1), y.mean(1)
    s = ((2 * mx * my + 6.5) * (2 * ((x * y).mean(1) - mx * my) + 58.5)) / ((mx ** 2 + my ** 2 + 6.5) * (x.var(1) + y.var(1) + 58.5))
    return cor, alfa, float(s.mean())


matriz = lambda im: np.asarray(im.convert('RGBA')).astype(np.float32)


def refazer(f):
    nome = os.path.relpath(f, hoje).replace('\\', '/')
    fonte = Image.open(os.path.join(originais, nome))
    a = matriz(fonte); im = fonte.convert('RGBA' if a[..., 3].min() < 255 else 'RGB'); alvo = [min(x, t) for x, t in zip(medir(a, matriz(Image.open(f))), TETO_DO_RELEVO if '-surface' in nome else TETO)]
    melhor = None
    for croma in ('4:2:0', '4:4:4'):
        baixo, alto = 30, 97
        while baixo < alto:
            q = (baixo + alto) // 2; b = io.BytesIO(); im.save(b, 'AVIF', quality=q, speed=6, subsampling=croma, max_threads=2)
            bom = all(n >= m - t for n, m, t in zip(medir(a, matriz(Image.open(io.BytesIO(b.getvalue())))), alvo, (.02, .1, .0005)))
            if bom:
                alto = q
                if melhor is None or b.tell() < len(melhor[0]): melhor = b.getvalue(), q, croma
            else: baixo = q + 1
    destino = os.path.join(saida, nome[:-5] + '.avif'); os.makedirs(os.path.dirname(destino), exist_ok=True)
    if melhor is None: return nome, os.path.getsize(f), 0, 'NAO ALCANCOU'
    with open(destino, 'wb') as g: g.write(melhor[0])
    return nome, os.path.getsize(f), len(melhor[0]), melhor[1], melhor[2]


# O quarto argumento refaz so as imagens com esse pedaco no nome.
lista = sorted((f for f in glob(hoje + '/world/*.webp') if (sys.argv[3:] or [''])[0] in f), key=os.path.getsize)
soma = [0, 0]
with ThreadPoolExecutor(6) as x:
    for r in x.map(refazer, lista): print(*r, flush=True); soma[0] += r[1]; soma[1] += r[2] or r[1]
print('total %.1f -> %.1f MB' % (soma[0] / 2**20, soma[1] / 2**20))
