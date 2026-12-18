import * as compression from 'compression';

import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		cors: true,
		// The Meta webhook signs the exact bytes of the body, so they are kept.
		rawBody: true,
	});

	// Behind a reverse proxy, the visitor's address is only known if the proxy is
	// trusted: set TRUST_PROXY_HOPS to how many proxies sit in front of the API.
	// Left unset, every request counts as coming from the proxy itself.
	const trustProxyHops: number = Number(process.env.TRUST_PROXY_HOPS ?? 0);

	if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
		app.getHttpAdapter().getInstance().set('trust proxy', trustProxyHops);
	}

	// A site with many sections is saved in one request, well past the 100kb
	// the parser allows by default. Set here so the raw body is still kept.
	app.useBodyParser('json', { limit: '2mb' });

	app.use(compression());

	await app.listen(process.env.PORT);
}

bootstrap();
