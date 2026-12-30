package android.webkit;

/** Yalnız kompilyasiya üçün (API 26). */
public abstract class RenderProcessGoneDetail {
    public abstract boolean didCrash();

    public abstract int rendererPriorityAtExit();
}
