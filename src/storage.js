/* ============================================================
   SUPABASE STORAGE ADAPTER
   ------------------------------------------------------------
   This connects your site to a real, shared database (Supabase),
   so articles and projects you add in the admin panel show up
   for EVERY visitor, not just in your own browser.

   The two values below are safe to keep in this file:
     - SUPABASE_URL is just your project's address.
     - SUPABASE_PUBLISHABLE_KEY is designed to be public — it only
       allows what the database's row-level security policies
       permit (read/write on the `articles` and `projects` tables
       only). It is NOT the secret key, and never should be.
   ============================================================ */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://imtkyrvfjdjgikpdnhsa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_9rYSTgfAQxyOmiVjA5cTeg_yzH1ugl8";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Maps our app's internal storage keys to real Supabase table names.
const TABLE_FOR_KEY = {
  portfolio_articles_v1: "articles",
  portfolio_projects_v1: "projects",
};

// Converts a database row (snake_case-free, already matches our shape)
// back into the shape the app expects. Articles and projects already
// use matching field names except "description" <-> "desc" for projects.
function rowToProject(row) {
  return {
    id: row.id,
    name: row.name,
    desc: row.description,
    stack: row.stack || [],
    status: row.status,
    link: row.link || "",
    repo: row.repo || "",
  };
}

function projectToRow(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.desc,
    stack: p.stack || [],
    status: p.status,
    link: p.link || null,
    repo: p.repo || null,
  };
}

function rowToArticle(row) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    tags: row.tags || [],
    excerpt: row.excerpt || "",
    body: row.body,
  };
}

function articleToRow(a) {
  return {
    id: a.id,
    title: a.title,
    date: a.date,
    tags: a.tags || [],
    excerpt: a.excerpt || "",
    body: a.body,
  };
}

export const storage = {
  async get(key) {
    const table = TABLE_FOR_KEY[key];
    if (!table) return null;

    const { data, error } = await supabase.from(table).select("*");
    if (error) {
      console.error(`Supabase read error (${table}):`, error.message);
      return null;
    }

    const list = table === "projects" ? data.map(rowToProject) : data.map(rowToArticle);
    return { key, value: JSON.stringify(list) };
  },

  // `value` is a JSON string representing the FULL current list (this is how
  // the app's existing save() functions work). We sync it to Supabase by
  // replacing all rows with whatever the app currently has in memory.
  //
  // Returns null on ANY failure so the app can tell the difference between
  // "saved for real" and "looked like it saved but didn't" — Supabase can
  // silently return zero rows affected when row-level security blocks a
  // write, with no error thrown, so we double-check the actual row count.
  async set(key, value) {
    const table = TABLE_FOR_KEY[key];
    if (!table) return null;

    let list;
    try {
      list = JSON.parse(value);
    } catch {
      return null;
    }

    const rows = table === "projects" ? list.map(projectToRow) : list.map(articleToRow);

    const { error: deleteError } = await supabase.from(table).delete().neq("id", "__never_matches__");
    if (deleteError) {
      console.error(`Supabase delete error (${table}):`, deleteError.message);
      return null;
    }

    if (rows.length > 0) {
      const { data: inserted, error: insertError } = await supabase.from(table).insert(rows).select();
      if (insertError) {
        console.error(`Supabase insert error (${table}):`, insertError.message);
        return null;
      }
      // If RLS silently blocked the write, Supabase returns success with
      // zero rows back instead of an error. Catch that case explicitly.
      if (!inserted || inserted.length !== rows.length) {
        console.error(`Supabase insert mismatch (${table}): expected ${rows.length}, got ${inserted?.length ?? 0}. Check row-level security policies.`);
        return null;
      }
    }

    return { key, value };
  },
};
