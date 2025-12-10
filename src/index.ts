import postgres from 'postgres';

declare global {
	namespace Cloudflare {
		interface Env {
			DATABASE_URL?: string;
		}
	}
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		let ip = '';
		try {
			const ipResponse = await fetch('https://api.ipify.org?format=json');
			const ipData = (await ipResponse.json()) as { ip: string };
			ip = ipData.ip;
		} catch (error) {
			ip = 'unknown';
		}
		if (!env.DATABASE_URL) {
			return new Response('DATABASE_URL secret is not set', { status: 500 });
		}
		let sql: postgres.Sql | null = null;
		try {

			sql = postgres(env.DATABASE_URL);
			await sql`SELECT 1`;
			await sql.end();

			const msg = `Success - was able to connect and query the database from worker IP address: ${ip}`;

			return new Response(msg);
		} catch (error) {
			if (sql) {
				await sql.end().catch(() => {});
			}
			return new Response(`Error - ${error instanceof Error ? error.message : String(error)} from worker IP address: ${ip}`, {
				status: 500,
			});
		}
	},
} satisfies ExportedHandler<Env>;
