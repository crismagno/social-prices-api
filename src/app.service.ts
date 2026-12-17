import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
	public getHello(): string {
		return 'Hello World! Date: 16/12/2026 23:34';
	}

	public getHealth(): string {
		return 'OK';
	}
}
