package com.godot.game;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Android-in qəza qeydini (tombstone, protobuf) oxuyur: siqnal, səbəb və çökən axının çağırış yeri. */
final class Qeza {
	private final byte[] b;
	private int i;
	private final int son;
	private long n;      // son oxunan ədəd
	private int f, bas, uz; // sahə, bayt sahəsinin yeri və uzunluğu

	private Qeza(byte[] b, int i, int son) {
		this.b = b;
		this.i = i;
		this.son = son;
	}

	private long var() {
		long r = 0;
		for (int s = 0; i < son && s < 64; s += 7) {
			byte c = b[i++];
			r |= (long) (c & 127) << s;
			if (c >= 0) {
				break;
			}
		}
		return r;
	}

	private boolean novbeti() {
		if (i >= son) {
			return false;
		}
		long k = var();
		f = (int) (k >>> 3);
		uz = -1;
		switch ((int) (k & 7)) {
			case 0: n = var(); return true;
			case 1: i += 8; return true;
			case 5: i += 4; return true;
			case 2:
				uz = (int) var();
				bas = i;
				if (uz < 0 || uz > son - i) {
					return false;
				}
				i += uz;
				return true;
			default: return false;
		}
	}

	private Qeza ic() { return new Qeza(b, bas, bas + uz); }
	private String metn() { return uz < 0 ? "" : new String(b, bas, uz, StandardCharsets.UTF_8); }

	static String oxu(InputStream in) throws IOException {
		ByteArrayOutputStream o = new ByteArrayOutputStream();
		byte[] t = new byte[65536];
		for (int k; (k = in.read(t)) > 0 && o.size() < (32 << 20);) {
			o.write(t, 0, k);
		}
		in.close();
		return oxu(o.toByteArray());
	}

	static String oxu(byte[] d) {
		StringBuilder s = new StringBuilder();
		long tid = -1;
		Qeza p = new Qeza(d, 0, d.length);
		while (p.novbeti()) {
			if (p.f == 6 && p.uz < 0) {
				tid = p.n;
			} else if (p.f == 10 && p.uz >= 0) {
				Qeza q = p.ic();
				while (q.novbeti()) {
					if (q.f == 2 || q.f == 4) {
						s.append(q.metn()).append(' ');
					} else if (q.f == 9 && q.uz < 0) {
						s.append("0x").append(Long.toHexString(q.n));
					}
				}
				s.append('\n');
			} else if (p.f == 14 && p.uz > 0) {
				s.append("abort: ").append(kes(p.metn(), 400)).append('\n');
			} else if (p.f == 15 && p.uz >= 0) {
				Qeza q = p.ic();
				while (q.novbeti()) {
					if (q.f == 1 && q.uz >= 0) {
						s.append(kes(q.metn(), 300)).append('\n');
					}
				}
			}
		}
		p = new Qeza(d, 0, d.length);
		while (p.novbeti()) {
			if (p.f != 16 || p.uz < 0) {
				continue;
			}
			long id = -2;
			Qeza ax = null;
			Qeza q = p.ic();
			while (q.novbeti()) {
				if (q.f == 1 && q.uz < 0) {
					id = q.n;
				} else if (q.f == 2 && q.uz >= 0) {
					ax = q.ic();
				}
			}
			if (id != tid || ax == null) {
				continue;
			}
			int say = 0;
			while (ax.novbeti()) {
				if (ax.f == 2 && ax.uz >= 0) {
					s.append("axın ").append(ax.metn()).append('\n');
				} else if (ax.f == 4 && ax.uz >= 0 && say < 24) {
					long pc = 0;
					String ad = "", fayl = "";
					Qeza k = ax.ic();
					while (k.novbeti()) {
						if (k.f == 1 && k.uz < 0) {
							pc = k.n;
						} else if (k.f == 4) {
							ad = k.metn();
						} else if (k.f == 6) {
							fayl = k.metn();
						}
					}
					s.append('#').append(say++).append(' ').append(Long.toHexString(pc)).append(' ').append(fayl.substring(fayl.lastIndexOf('/') + 1)).append(' ').append(kes(ad, 70)).append('\n');
				}
			}
		}
		return s.toString();
	}

	private static String kes(String s, int n) { return s.length() > n ? s.substring(0, n) : s; }
}
