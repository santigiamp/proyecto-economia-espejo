"""Economía Espejo · pasa las texturas de Poly Haven (CC0) a las que usa el juego.

Uso: python3 hacer_texturas.py <carpeta con los .jpg bajados> <carpeta de salida>

Cada una deja tres láminas: color, relieve y aspecto (sombra de rendijas en el rojo, rugosidad en el verde).
La de tierra deja solo el color, que es lo único que usa el terreno.
El color se lleva al promedio que dice `TEXTURAS`, para que cada casa conserve la pintura que le eligió el juego.
"""
import os
import sys

import numpy as np
from PIL import Image

LADO = 1024
# nombre en el juego: (textura de Poly Haven, promedio de color en luz lineal)
TEXTURAS = {
    'revoque': ('painted_plaster_wall', (0.822, 0.813, 0.795)),
    'ladrillo': ('red_brick_03', (0.308, 0.147, 0.096)),
    'teja': ('clay_roof_tiles_02', (0.628, 0.596, 0.562)),
    'pizarra': ('roof_slates_03', (0.72, 0.72, 0.734)),
    'chapa': ('corrugated_iron', (0.704, 0.704, 0.703)),
    'hormigon': ('white_plaster_02', (0.617, 0.603, 0.569)),
    'asfalto': ('asphalt_04', (0.105, 0.105, 0.108)),
    'pasto': ('leafy_grass', (0.060, 0.128, 0.018)),
    'corteza': ('bark_brown_02', (0.33, 0.30, 0.26)),
    'tierra': ('brown_mud_02', (0.278, 0.187, 0.11)),
}

# la de pizarra trae arriba el remate del techo, que no se tiene que repetir
SIN_REMATE = {'pizarra': 0.068}

# el juego les da el color: la foto aporta solo el claro y el oscuro
SE_PINTAN = {'teja', 'pizarra', 'chapa', 'revoque', 'corteza'}
CONTRASTE_AL_PINTAR = 0.55

SOLO_COLOR = {'tierra'}

CEMENTO, LOSAS, ANCHO_DE_JUNTA, TONO_DE_VEREDA = 'white_plaster_02', 4, 5, (0.45, 0.425, 0.385)


def a_lineal(valor):
    return np.where(valor <= 0.04045, valor / 12.92, ((valor + 0.055) / 1.055) ** 2.4)


def a_pantalla(valor):
    valor = np.clip(valor, 0, 1)
    return np.where(valor <= 0.0031308, valor * 12.92, 1.055 * valor ** (1 / 2.4) - 0.055)


def lleva_al_tono(imagen, tono, sin_color):
    lineal = a_lineal(np.asarray(imagen, np.float32) / 255)
    if sin_color:
        lineal = np.repeat(lineal @ np.array([[0.2126], [0.7152], [0.0722]], np.float32), 3, axis=2)
        lineal = lineal.mean() + (lineal - lineal.mean()) * CONTRASTE_AL_PINTAR
    lineal *= np.array(tono, np.float32) / lineal.reshape(-1, 3).mean(0)
    return Image.fromarray((a_pantalla(lineal) * 255 + 0.5).astype(np.uint8))


def recorta(imagen, nombre):
    arriba = int(imagen.height * SIN_REMATE.get(nombre, 0))
    return imagen.crop((0, arriba, imagen.width, imagen.height))


def guarda(imagen, archivo, calidad):
    imagen.convert('RGB').resize((LADO, LADO), Image.LANCZOS).save(archivo, quality=calidad, method=6)
    return os.path.getsize(archivo)


def hace_vereda(entrada, salida):
    """Losas de cemento: la superficie es de una foto y las juntas se dibujan encima."""
    azar = np.random.default_rng(7)
    abre = lambda cual: np.asarray(Image.open(f'{entrada}/{CEMENTO}.{cual}.jpg').convert('RGB').resize((LADO, LADO), Image.LANCZOS), np.float32)
    paso = LADO // LOSAS
    lejos = np.abs((np.arange(LADO) + paso / 2) % paso - paso / 2)  # puntos hasta la junta más cercana
    junta = np.clip(1 - np.minimum(lejos[None, :], lejos[:, None]) / ANCHO_DE_JUNTA, 0, 1)
    gris = a_lineal(abre('color') / 255) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    gris = gris / gris.mean()
    for i in range(LOSAS):
        for j in range(LOSAS):
            losa = np.s_[i * paso:(i + 1) * paso, j * paso:(j + 1) * paso]
            gris[losa] = np.rot90(gris[losa], azar.integers(4)) * azar.uniform(0.94, 1.05)  # cada losa, de otra tanda
    gris *= 1 - 0.62 * junta
    color = gris[..., None] * np.array(TONO_DE_VEREDA) / gris.mean()
    altura = -junta * 3
    normal = abre('normal') / 127.5 - 1
    normal[..., 0] -= np.gradient(altura, axis=1)
    normal[..., 1] += np.gradient(altura, axis=0)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    aspecto = abre('arm')
    aspecto[..., 0] = 255 * (1 - 0.6 * junta)
    laminas = {'color': (a_pantalla(color) * 255, 82), 'relieve': ((normal + 1) * 127.5, 88), 'aspecto': (aspecto, 78)}
    return sum(
        guarda(Image.fromarray(np.clip(datos, 0, 255).astype(np.uint8)), f'{salida}/vereda.{cual}.webp', calidad)
        for cual, (datos, calidad) in laminas.items()
    )


def main(entrada, salida):
    os.makedirs(salida, exist_ok=True)
    total = 0
    for nombre, (origen, tono) in TEXTURAS.items():
        abre = lambda cual: recorta(Image.open(os.path.join(entrada, f'{origen}.{cual}.jpg')).convert('RGB'), nombre)
        total += guarda(lleva_al_tono(abre('color'), tono, nombre in SE_PINTAN), f'{salida}/{nombre}.color.webp', 82)
        if nombre in SOLO_COLOR:
            continue
        total += guarda(abre('normal'), f'{salida}/{nombre}.relieve.webp', 88)
        total += guarda(abre('arm'), f'{salida}/{nombre}.aspecto.webp', 78)
    total += hace_vereda(entrada, salida)
    print(f'{len(TEXTURAS) + 1} texturas, {total / 1048576:.1f} MB')


if __name__ == '__main__':
    main(*sys.argv[1:3])
