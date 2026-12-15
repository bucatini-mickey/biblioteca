package io.github.bucatinimickey.biblioteca

import android.content.Context
import org.json.JSONObject

/** One book's glance, as the Library works it out (src/shell/glance.ts). */
data class Glance(val id: String, val title: String, val n: String, val label: String, val line: String, val list: List<String>, val hot: Boolean, val ink: String?, val cloth: String?)

/** What the Library last told the widgets, kept on the device. */
object Glances {
    private const val KEY = "glances"
    fun save(ctx: Context, json: String) = ctx.getSharedPreferences(KEY, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()

    /** When they were worked out (ISO time) and each book's, or null before the Library has first been opened. */
    fun read(ctx: Context): Pair<String, Map<String, Glance>>? {
        val text = ctx.getSharedPreferences(KEY, Context.MODE_PRIVATE).getString(KEY, null) ?: return null
        return try {
            val o = JSONObject(text)
            val books = o.getJSONArray("books")
            val out = LinkedHashMap<String, Glance>()
            for (i in 0 until books.length()) {
                val b = books.getJSONObject(i)
                val l = b.optJSONArray("list")
                out[b.getString("id")] = Glance(
                    b.getString("id"), b.getString("title"), b.optString("n"), b.optString("label"), b.optString("line"),
                    if (l == null) emptyList() else (0 until l.length()).map { l.getString(it) },
                    b.optBoolean("hot"), b.optString("ink").ifEmpty { null }, b.optString("cloth").ifEmpty { null }
                )
            }
            Pair(o.optString("at"), out)
        } catch (e: Exception) { null }
    }
}
